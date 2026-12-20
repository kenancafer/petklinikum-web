'use client';

import { useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors,
  type Announcements, type DragEndEvent, type ScreenReaderInstructions,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { ConfirmDialog } from '@/components/panel/ConfirmDialog';
import { prepareImage, validateImageFile } from '@/lib/panel/imageUpload';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { deleteImage, registerImage, reorderImages, updateAltText } from './actions';

export type GalleryItem = { id: string; altText: string; url: string };

type Progress = { key: number; name: string; status: string; error: boolean };

const instructions: ScreenReaderInstructions = {
  draggable:
    'Sırayı değiştirmek için Boşluk tuşuna basın, ok tuşlarıyla taşıyın, Boşluk ile bırakın. Vazgeçmek için Esc tuşuna basın.',
};

function Tile({
  item, pos, total, onNotice, onDelete,
}: {
  item: GalleryItem; pos: number; total: number;
  onNotice: (ok: boolean, text: string) => void; onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [alt, setAlt] = useState(item.altText);
  const [saving, setSaving] = useState(false);
  const altId = useId();
  const label = item.altText || `${pos}. fotoğraf`;

  async function save() {
    setSaving(true);
    try {
      const res = await updateAltText(item.id, alt);
      onNotice(res.ok, res.message);
    } catch {
      onNotice(false, 'Kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <li
      ref={setNodeRef}
      data-testid="gallery-item"
      className="panel-gallery-item"
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.7 : 1 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.url} alt={item.altText} loading="lazy" />
      <div className="panel-gallery-bar">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="panel-handle"
          {...attributes}
          {...listeners}
          aria-label={`"${label}" sırasını değiştir`}
          aria-describedby={undefined}
        >
          <GripVertical aria-hidden="true" size={22} />
        </button>
        <span className="panel-hint">{pos} / {total}</span>
      </div>
      <div className="panel-field">
        <label htmlFor={altId}>Fotoğraf açıklaması ({pos}. fotoğraf)</label>
        <input id={altId} value={alt} maxLength={150} onChange={(e) => setAlt(e.target.value)} />
      </div>
      <div className="panel-actions">
        <button type="button" className="panel-btn" disabled={saving || alt.trim() === item.altText} onClick={() => void save()}>
          Açıklamayı kaydet
        </button>
        <ConfirmDialog
          triggerLabel="Sil"
          triggerAriaLabel={`${pos}. fotoğrafı sil`}
          text="Bu fotoğraf silinsin mi? Bu işlem geri alınamaz."
          confirmLabel="Evet, sil"
          onConfirm={onDelete}
        />
      </div>
    </li>
  );
}

export function GalleryManager({ items: serverItems }: { items: GalleryItem[] }) {
  const router = useRouter();
  const [seen, setSeen] = useState(serverItems);
  const [items, setItems] = useState(serverItems);
  if (seen !== serverItems) {
    setSeen(serverItems);
    setItems(serverItems);
  }
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const nameOf = (id: string | number) => {
    const i = items.findIndex((x) => x.id === id);
    return `${i + 1}. fotoğraf`;
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${nameOf(active.id)} seçildi.`,
    onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)}, ${nameOf(over.id)} konumuna taşındı.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `${nameOf(active.id)} bırakıldı.` : `${nameOf(active.id)} yerinde bırakıldı.`),
    onDragCancel: ({ active }) => `Taşıma iptal edildi. ${nameOf(active.id)} yerinde.`,
  };

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((x) => x.id === active.id);
    const to = items.findIndex((x) => x.id === over.id);
    if (from < 0 || to < 0) return;
    const before = items;
    const after = arrayMove(before, from, to);
    setItems(after);
    try {
      const res = await reorderImages(after.map((x) => x.id));
      setNotice({ ok: res.ok, text: res.message });
      if (!res.ok) setItems(before);
    } catch {
      setItems(before);
      setNotice({ ok: false, text: 'Sıra kaydedilemedi. Lütfen tekrar deneyin.' });
    }
  }

  async function remove(id: string) {
    try {
      const res = await deleteImage(id);
      setNotice({ ok: res.ok, text: res.ok ? 'Fotoğraf silindi.' : res.message });
      if (res.ok) setItems((prev) => prev.filter((x) => x.id !== id));
      router.refresh();
    } catch {
      setNotice({ ok: false, text: 'Silinemedi. Lütfen tekrar deneyin.' });
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    const base = Date.now();
    setBusy(true);
    setNotice(null);
    setProgress(list.map((f, i) => ({ key: base + i, name: f.name, status: 'Hazırlanıyor', error: false })));
    const set = (i: number, status: string, error = false) =>
      setProgress((prev) => prev.map((p, j) => (j === i ? { ...p, status, error } : p)));
    const supabase = createBrowserSupabase();

    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      const invalid = validateImageFile(file);
      if (invalid) { set(i, invalid, true); continue; }
      let path: string | null = null;
      try {
        const { blob, width, height } = await prepareImage(file);
        set(i, 'Yükleniyor');
        path = `${new Date().getFullYear()}/${crypto.randomUUID()}.webp`;
        const up = await supabase.storage.from('gallery').upload(path, blob, { contentType: 'image/webp', upsert: false });
        if (up.error) throw new Error('Yüklenemedi. Lütfen tekrar deneyin.');
        const res = await registerImage({ storagePath: path, altText: '', width, height });
        if (!res.ok) {
          await supabase.storage.from('gallery').remove([path]).catch(() => undefined);
          set(i, res.message, true);
          continue;
        }
        set(i, 'Tamamlandı');
      } catch (err) {
        if (path) await supabase.storage.from('gallery').remove([path]).catch(() => undefined);
        set(i, err instanceof Error && err.message.startsWith('Yüklenemedi') ? err.message : 'Fotoğraf işlenemedi. Başka bir dosya deneyin.', true);
      }
    }
    setBusy(false);
    if (input.current) input.current.value = '';
    router.refresh();
  }

  return (
    <>
      <div className="panel-field">
        <label htmlFor={inputId}>Fotoğraf yükle</label>
        <input
          id={inputId}
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => void onFiles(e.target.files)}
        />
        <small className="panel-hint">JPG, PNG veya WebP. Büyük fotoğraflar otomatik küçültülür.</small>
      </div>
      {progress.length > 0 && (
        <ul className="panel-list panel-upload-list" aria-label="Yükleme durumu">
          {progress.map((p) => (
            <li key={p.key} className="panel-list-item" role={p.error ? 'alert' : undefined}>
              <strong>{p.name}</strong> <span>{p.status}</span>
            </li>
          ))}
        </ul>
      )}
      <h2>Fotoğraflar</h2>
      {notice && (
        <p role={notice.ok ? 'status' : 'alert'} className={notice.ok ? 'panel-ok' : 'panel-alert'}>{notice.text}</p>
      )}
      {items.length === 0 ? (
        <p>Henüz fotoğraf yok.</p>
      ) : (
        <DndContext
          id="gallery-dnd"
          sensors={sensors}
          collisionDetection={closestCenter}
          accessibility={{ announcements, screenReaderInstructions: instructions }}
          onDragEnd={(e) => void onDragEnd(e)}
        >
          <SortableContext items={items.map((x) => x.id)} strategy={rectSortingStrategy}>
            <ul className="panel-gallery-grid">
              {items.map((it, i) => (
                <Tile
                  key={it.id}
                  item={it}
                  pos={i + 1}
                  total={items.length}
                  onNotice={(ok, text) => setNotice({ ok, text })}
                  onDelete={() => void remove(it.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </>
  );
}
