import { requireUser } from '@/lib/auth';
import PanelNav from '../PanelNav';

export default async function PanelShell({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="panel">
      <PanelNav />
      <main className="panel-main">{children}</main>
    </div>
  );
}
