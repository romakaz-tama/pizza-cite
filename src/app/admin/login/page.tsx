"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function AdminLoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="mx-auto mt-16 max-w-sm space-y-4 rounded-3xl bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold">Вход для персонала</h1>
      <label className="block">
        <span className="mb-1 block text-sm text-muted">Логин</span>
        <input name="user" autoComplete="username" required defaultValue="admin" className="w-full rounded-xl border border-line px-4 py-3 outline-none focus:border-brand-500" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-muted">Пароль</span>
        <input name="password" type="password" autoComplete="current-password" required className="w-full rounded-xl border border-line px-4 py-3 outline-none focus:border-brand-500" />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="w-full rounded-full bg-brand-500 py-3 font-semibold text-white hover:bg-brand-600 disabled:opacity-50">
        {pending ? "Входим…" : "Войти"}
      </button>
    </form>
  );
}
