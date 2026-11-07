import type { ComponentProps } from "react";

type ButtonVariant = "default" | "danger";

type ButtonProps = ComponentProps<"button"> & {
  /** 見た目の種類。`danger` は削除などの破壊的操作に使う。 */
  variant?: ButtonVariant;
};

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  default: "text-slate-800",
  danger: "text-red-700",
};

/**
 * アプリ共通の小さなボタン。`<button>` の属性はそのまま渡せる。
 * @param props.variant 見た目の種類（既定は `default`）
 * @param props.className 追加のクラス（レイアウト調整用）
 */
export function Button({
  variant = "default",
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`cursor-pointer rounded border border-slate-300 bg-white px-2 py-0.5 text-xs hover:bg-slate-50 disabled:cursor-default disabled:opacity-40 ${VARIANT_CLASS[variant]} ${className}`}
      {...rest}
    />
  );
}
