
import { NextResponse } from 'next/server';
import db from '../../lib/db';
import bcrypt from 'bcryptjs';

// GET: ดึงข้อมูลผู้ใช้ทั้งหมด
export async function GET() {
  try {
    const [rows] = await db.query(
      'SELECT id, firstname, fullname, lastname, username, status FROM tbl_users'
    );

    return NextResponse.json({
      status: 'ok',
      data: rows
    }, { status: 200 });

  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Database error' },
      { status: 500 }
    );
  }
}

// POST: เพิ่มข้อมูลผู้ใช้
export async function POST(req) {
  try {
    const body = await req.json();

    const {
      firstname,
      fullname,
      lastname,
      username,
      password,
      status = 'active'
    } = body;

    // ตรวจสอบข้อมูลว่าง
    if (
      !firstname?.trim() ||
      !fullname?.trim() ||
      !lastname?.trim() ||
      !username?.trim() ||
      !password
    ) {
      return NextResponse.json(
        { error: 'กรุณากรอกข้อมูลให้ครบถ้วน' },
        { status: 400 }
      );
    }

    // ตรวจสอบ Username ซ้ำ
    const [existing] = await db.query(
      'SELECT id FROM tbl_users WHERE username = ? LIMIT 1',
      [username.trim()]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Username นี้ถูกใช้งานแล้ว' },
        { status: 409 }
      );
    }

    // เข้ารหัส Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // เพิ่มข้อมูลลงฐานข้อมูล
    const [result] = await db.query(
      `INSERT INTO tbl_users
      (firstname, fullname, lastname, username, password, status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        firstname.trim(),
        fullname.trim(),
        lastname.trim(),
        username.trim(),
        hashedPassword,
        status.trim()
      ]
    );

    // เพิ่มข้อมูลสำเร็จ
    return NextResponse.json({
      status: 'ok',
      message: 'เพิ่มข้อมูลผู้ใช้สำเร็จ',
      id: result.insertId,
      data: {
        id: result.insertId,
        firstname: firstname.trim(),
        fullname: fullname.trim(),
        lastname: lastname.trim(),
        username: username.trim(),
        status: status.trim()
      }
    }, { status: 201 });

  } catch (err) {
    console.error('Database insert error:', err);

    if (err.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'Username นี้ถูกใช้งานแล้ว' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Database error', details: err.message },
      { status: 500 }
    );
  }
}
