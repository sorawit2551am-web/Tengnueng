import { NextResponse } from 'next/server';
import db from '../../../lib/db';

// GET: ดึงข้อมูลผู้ใช้ตาม ID
export async function GET(request, context) {
  try {
    // ใน Next.js รุ่นใหม่ params เป็น Promise จึงต้อง await ก่อน
    const { id } = await context.params;

    // ตรวจสอบว่า id เป็นตัวเลขจำนวนเต็มบวก
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json(
        { status: 'error', message: 'Invalid user ID' },
        { status: 400 }
      );
    }

    // ระบุคอลัมน์ที่ต้องการ และหลีกเลี่ยงการดึง password ออกมา
    const [rows] = await db.query(
      'SELECT id, firstname, fullname, lastname, username, status, created_at, updated_at FROM tbl_users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { status: 'error', message: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: 'ok',
      data: rows[0],
    });
  } catch (err) {
    console.error('Database query error:', err);
    return NextResponse.json(
      { error: 'Database error', details: err.message },
      { status: 500 }
    );
  }
}

// PUT: แก้ไขข้อมูลผู้ใช้ตาม ID
export async function PUT(request, context) {
  try {
    const { id } = await context.params;
    const userId = Number(id);

    // ตรวจสอบ ID
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json(
        { status: 'error', message: 'Invalid user ID' },
        { status: 400 }
      );
    }

    // รับข้อมูลจาก Body
    const body = await request.json();

    const {
      firstname,
      fullname,
      lastname,
      username,
      status = 'active'
    } = body;

    // ตรวจสอบข้อมูล
    if (!firstname || !fullname || !lastname || !username) {
      return NextResponse.json(
        { error: 'กรุณากรอกข้อมูลให้ครบถ้วน' },
        { status: 400 }
      );
    }

    // ตรวจสอบว่ามีผู้ใช้นี้หรือไม่
    const [users] = await db.query(
      'SELECT id FROM tbl_users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลผู้ใช้' },
        { status: 404 }
      );
    }

    // อัปเดตข้อมูลผู้ใช้
    await db.query(
      `UPDATE tbl_users
       SET firstname = ?, fullname = ?, lastname = ?,
           username = ?, status = ?
       WHERE id = ?`,
      [
        firstname.trim(),
        fullname.trim(),
        lastname.trim(),
        username.trim(),
        status.trim(),
        userId
      ]
    );

    return NextResponse.json({
      status: 'ok',
      message: 'แก้ไขข้อมูลผู้ใช้สำเร็จ',
      id: userId
    }, { status: 200 });

  } catch (err) {
    console.error('Database update error:', err);

    return NextResponse.json(
      { error: 'Database error', details: err.message },
      { status: 500 }
    );
  }
}