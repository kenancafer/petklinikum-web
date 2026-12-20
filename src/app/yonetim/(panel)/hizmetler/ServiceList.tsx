'use client';

import { startTransition, useActionState, useCallback, useState } from 'react';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors,
  type Announcements, type DragEndEvent, type ScreenReaderInstructions,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { ICONS } from '@/components/icons';
import { ConfirmDialog } from '@/components/panel/ConfirmDialog';
import { FormMessage } from '@/components/panel/FormMessage';
import type { IconKey } from '@/lib/content/types';
import { deleteService, reorderServices, setServiceVisibility } from './actions';
import { ServiceForm, type ServiceRow } from './ServiceForm';

export type GroupRows = { id: string; name: string; services: ServiceRow[] };

const instructions: ScreenReaderInstructions = {
  draggable:
    'Sırayı değiştirmek için Boşluk tuşuna basın, ok tuşlarıyla yukarı veya aşağı taşıyın, Boşluk ile bırakın. Vazgeçmek için Esc tuşuna basın.',
};

function Row({
  s, pos, total, onEdit, onToggle, onDelete,
}: {
  s: ServiceRow; pos: number; total: number;
  onEdit: () => void; onToggle: () => void; onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: s.id });
  const Icon = ICONS[s.icon as IconKey];
  return (
    <li
      ref={setNodeRef}
      className="panel-list-item panel-service"
      data-visible={s.isVisible}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.7 : s.isVisible ? 1 : 0.65 }}
    >
      <div className="panel-service-main">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="panel-handle"
          {...attributes}
          {...listeners}
          aria-label={`"${s.title}" sırasını değiştir`}
          aria-describedby={undefined}
        >
          <GripVertical aria-hidden="true" size={22} />
        </button>
        <div className="panel-service-text">
          <strong>
            {Icon && <Icon aria-hidden="true" size={18} />} {s.title}
          </strong>
          <span className="panel-hint">{pos} / {total}</span>
          <span>{s.description}</span>
        </div>
      </div>
      <div className="panel-actions">
        <button
          type="button"
          role="switch"
          aria-checked={s.isVisible}
          aria-label={`"${s.title}" sitede görünsün`}
          className="panel-switch"
          onClick={onToggle}
        >
          <span aria-hidden="true" className="panel-switch-knob" />
          <span aria-hidden="true">{s.isVisible ? 'Görünür' : 'Gizli'}</span>
        </button>
        <button type="button" className="panel-btn panel-btn-ghost" aria-label={`"${s.title}" düzenle`} onClick={onEdit}>
          Düzenle
        </button>
        <ConfirmDialog
          triggerLabel="Sil"
          triggerAriaLabel={`"${s.title}" sil`}
          text={`"${s.title}" silinsin mi? Bu işlem geri alınamaz.`}
          confirmLabel="Evet, sil"
          onConfirm={onDelete}
        />
      </div>
    </li>
  );
}

export function ServiceList({ groups: serverGroups }: { groups: GroupRows[] }) {
  // Sunucudan yeni veri gelince yerel (iyimser) durumu sıfırla.
  const [seen, setSeen] = useState(serverGroups);
  const [groups, setGroups] = useState(serverGroups);
  if (seen !== serverGroups) {
    setSeen(serverGroups);
    setGroups(serverGroups);
  }
  const [editing, setEditing] = useState<ServiceRow | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [delState, del] = useActionState(deleteService, null);
  const stopEditing = useCallback((message?: string) => {
    setEditing(null);
    if (message) setNotice({ ok: true, text: message });
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const titleOf = (id: string | number) => groups.flatMap((g) => g.services).find((s) => s.id === id)?.title ?? '';
  const announcements: Announcements = {
    onDragStart: ({ active }) => `"${titleOf(active.id)}" seçildi.`,
    onDragOver: ({ active, over }) => (over ? `"${titleOf(active.id)}", "${titleOf(over.id)}" konumuna taşındı.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `"${titleOf(active.id)}" bırakıldı.` : `"${titleOf(active.id)}" yerinde bırakıldı.`),
    onDragCancel: ({ active }) => `Taşıma iptal edildi. "${titleOf(active.id)}" yerinde.`,
  };

  function replaceGroup(id: string, fn: (g: GroupRows) => GroupRows) {
    setGroups((prev) => prev.map((g) => (g.id === id ? fn(g) : g)));
  }

  async function onDragEnd(group: GroupRows, e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = group.services.findIndex((s) => s.id === active.id);
    const to = group.services.findIndex((s) => s.id === over.id);
    if (from < 0 || to < 0) return;
    const before = group.services;
    const after = arrayMove(before, from, to);
    replaceGroup(group.id, (g) => ({ ...g, services: after }));
    try {
      const res = await reorderServices(group.id, after.map((s) => s.id));
      setNotice({ ok: res.ok, text: res.message });
      if (!res.ok) replaceGroup(group.id, (g) => ({ ...g, services: before }));
    } catch {
      replaceGroup(group.id, (g) => ({ ...g, services: before }));
      setNotice({ ok: false, text: 'Sıra kaydedilemedi. Lütfen tekrar deneyin.' });
    }
  }

  async function toggle(group: GroupRows, s: ServiceRow) {
    const next = !s.isVisible;
    const set = (isVisible: boolean) =>
      replaceGroup(group.id, (g) => ({ ...g, services: g.services.map((x) => (x.id === s.id ? { ...x, isVisible } : x)) }));
    set(next);
    try {
      const res = await setServiceVisibility(s.id, next);
      setNotice({ ok: res.ok, text: res.message });
      if (!res.ok) set(s.isVisible);
    } catch {
      set(s.isVisible);
      setNotice({ ok: false, text: 'Kaydedilemedi. Lütfen tekrar deneyin.' });
    }
  }

  return (
    <>
      <ServiceForm
        key={editing?.id ?? 'new'}
        groups={groups.map(({ id, name }) => ({ id, name }))}
        row={editing}
        onDone={stopEditing}
      />
      <h2>Kayıtlı hizmetler</h2>
      {notice && (
        <p role={notice.ok ? 'status' : 'alert'} className={notice.ok ? 'panel-ok' : 'panel-alert'}>{notice.text}</p>
      )}
      <FormMessage state={delState} />
      {groups.map((g) => (
        <section key={g.id} aria-label={g.name} className="panel-service-group">
          <h3>{g.name}</h3>
          {g.services.length === 0 ? (
            <p>Bu bölümde henüz hizmet yok.</p>
          ) : (
            <DndContext
              id={`dnd-${g.id}`}
              sensors={sensors}
              collisionDetection={closestCenter}
              accessibility={{ announcements, screenReaderInstructions: instructions }}
              onDragEnd={(e) => void onDragEnd(g, e)}
            >
              <SortableContext items={g.services.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                <ul className="panel-list">
                  {g.services.map((s, i) => (
                    <Row
                      key={s.id}
                      s={s}
                      pos={i + 1}
                      total={g.services.length}
                      onEdit={() => { setEditing(s); window.scrollTo({ top: 0 }); }}
                      onToggle={() => void toggle(g, s)}
                      onDelete={() => startTransition(() => { const fd = new FormData(); fd.set('id', s.id); del(fd); })}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}
        </section>
      ))}
    </>
  );
}
