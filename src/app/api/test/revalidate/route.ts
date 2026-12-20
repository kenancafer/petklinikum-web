import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

// Yalnızca E2E testleri için. Çalışma anında E2E=1 ve doğru gizli anahtar yoksa 404.
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const secret = process.env.E2E_TEST_SECRET;
  if (process.env.E2E !== '1' || !secret || request.headers.get('x-test-secret') !== secret) {
    return new NextResponse('Not found', { status: 404 });
  }
  revalidatePath('/');
  return NextResponse.json({ revalidated: true });
}
