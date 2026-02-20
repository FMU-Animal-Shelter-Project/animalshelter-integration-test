import { db } from "@/lib/db";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export async function POST(request) {
    try {
        const { username, password } = await request.json();

        if (!username || !password) {
            return NextResponse.json({ ok: false, reason: "missing" }, { status: 400 });
        }

        const [rows] = await db.query("SELECT * FROM staffaccounts WHERE username = ?", [username]);

        if (rows.length === 0) {
            return NextResponse.json({ ok: false, reason: "invalid" });
        }

        const user = rows[0];

        if (user.is_active === 0 || user.is_active === false) {
            return NextResponse.json({ ok: false, reason: "inactive" });
        }

        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            return NextResponse.json({ ok: false, reason: "locked", locked_until: user.locked_until });
        }

        const passwordHash = user.password_hash || "";
        const matched = await bcrypt.compare(password, passwordHash);

        if (matched) {
            await db.query(
                "UPDATE staffaccounts SET failed_attempts = 0, locked_until = NULL, last_login = NOW() WHERE staff_id = ?",
                [user.staff_id]
            );

            return NextResponse.json({ ok: true, role: user.role });
        }

        // Incorrect password: increment failed_attempts and possibly lock account
        const newFailed = (user.failed_attempts || 0) + 1;

        if (newFailed >= MAX_FAILED) {
            await db.query(
                "UPDATE staffaccounts SET failed_attempts = ?, locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE staff_id = ?",
                [newFailed, LOCK_MINUTES, user.staff_id]
            );

            return NextResponse.json({ ok: false, reason: "locked", locked_until: new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() });
        } else {
            await db.query("UPDATE staffaccounts SET failed_attempts = ? WHERE staff_id = ?", [newFailed, user.staff_id]);
            return NextResponse.json({ ok: false, reason: "invalid", failed_attempts: newFailed, attempts_left: MAX_FAILED - newFailed });
        }
    } catch (error) {
        console.error("Login error:", error.message);
        console.error("Full error:", error);
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }
}
