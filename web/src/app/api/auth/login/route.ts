import { NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import bcrypt from 'bcryptjs';
import { createToken } from '../../../lib/auth';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı.' }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: 'Şifre hatalı.' }, { status: 401 });
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as 'PATRON' | 'MUHASEBE' | 'DEPO' | 'SATISCI',
    };

    const token = await createToken(sessionUser);
    const res = NextResponse.json({ user: sessionUser });
    res.cookies.set('erp_token', token, {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
  }
}