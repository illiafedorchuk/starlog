import "../../styles/auth.css";
import "../../styles/auth-animations.css";
import { useState } from "react";
import { useForm } from "react-hook-form";

type AuthMode = "login" | "register";

type AuthFields = { email: string; password: string; confirmPassword: string };

interface AuthFormProps {
  onSubmit?: (data: {
    email: string;
    password: string;
    mode: AuthMode;
  }) => void | Promise<void>;
  onGoogleAuth?: () => void;
  onAppleAuth?: () => void;
  className?: string;
}

export default function AuthForm({
  onSubmit,
  onGoogleAuth,
  onAppleAuth,
  className = "",
}: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const isRegister = mode === "register";
  const {
    register, handleSubmit, getValues, resetField, clearErrors, setError,
    formState: { errors, isSubmitting },
  } = useForm<AuthFields>({
    defaultValues: { email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldUnregister: true,
  });

  const submit = handleSubmit(async ({ email, password }) => {
    try {
      await onSubmit?.({ email: email.trim(), password, mode });
    } catch {
      setError("root.server", { type: "server", message: "Не вдалося увійти. Спробуйте ще раз." });
    }
  });

  const changeMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    resetField("password");
    resetField("confirmPassword");
    clearErrors();
    setShowPassword(false);
    setMode(nextMode);
  };

  return (
    <section
      className={`auth-form w-full max-w-[420px] rounded-[28px] p-6 sm:p-9 ${className}`}
    >
      {/* Heading */}
      <div key={`heading-${mode}`} className="auth-mode-content mb-7 text-center">
        <h2 className="font-display text-3xl font-medium text-white">
          {isRegister ? "Create account" : "Welcome back"}
        </h2>

      </div>

      {/* Tabs */}
      <div className="mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-black/20 p-1">
        {(["login", "register"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => changeMode(item)}
            disabled={isSubmitting}
            aria-pressed={mode === item}
            className={`rounded-lg py-1 text-xs transition-all duration-300 ${
              mode === item
                ? "bg-white/10 text-white shadow-lg"
                : "text-white/45 hover:text-white"
            }`}
          >
            {item === "login" ? "Sign In" : "Sign Up"}
          </button>
        ))}
      </div>

      {/* Animated content */}
      <div key={`content-${mode}`} className="auth-mode-content">
        {/* Social buttons */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={onGoogleAuth}
            className="auth-social"
          >
            <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
              <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2l6.6 5.1c3.8-3.5 6.1-8.7 6.1-15Z"/>
              <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4l-6.8 5.2C9.2 39.5 16 44 24 44Z"/>
              <path fill="#FBBC05" d="M12.6 27.7a12 12 0 0 1 0-7.4l-6.8-5.2a20 20 0 0 0 0 17.8l6.8-5.2Z"/>
              <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4 16 4 9.2 8.5 5.8 15.1l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z"/>
            </svg>
            Continue with Google
          </button>

          <button
            type="button"
            onClick={onAppleAuth}
            className="auth-social"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
              <path d="M16.37 12.53c.02 2.08 1.82 2.77 1.84 2.78-.02.05-.29.99-.95 1.96-.57.84-1.16 1.68-2.09 1.7-.91.02-1.2-.55-2.24-.55s-1.36.53-2.22.57c-.89.03-1.57-.91-2.15-1.75-1.17-1.7-2.06-4.8-.86-6.9.6-1.04 1.67-1.7 2.83-1.72.88-.02 1.72.6 2.27.6.55 0 1.58-.74 2.67-.63.46.02 1.74.18 2.56 1.37-.07.04-1.53.89-1.51 2.57ZM14.62 6.94c.47-.57.79-1.36.7-2.15-.68.03-1.5.45-1.99 1.02-.44.5-.82 1.31-.72 2.08.76.06 1.54-.39 2.01-.95Z"/>
            </svg>
            Continue with Apple
          </button>
        </div>

        {/* Divider */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] tracking-widest text-white/35">
            OR
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Form */}
        <form onSubmit={submit} className="space-y-2" noValidate>
          <div>
            <label htmlFor="auth-email" className="auth-label">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              {...register("email", {
                setValueAs: (value: string) => value.trim(),
                required: "Введіть електронну пошту.",
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Введіть коректну електронну пошту." },
              })}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "auth-email-error" : undefined}
              placeholder="name@example.com"
              className="auth-input"
            />
            {errors.email && <p id="auth-email-error" role="alert" className="text-xs text-red-300">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="auth-password" className="auth-label">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                minLength={8}
                {...register("password", {
                  required: "Введіть пароль.",
                  minLength: { value: 8, message: "Пароль повинен містити мінімум 8 символів." },
                  deps: isRegister ? ["confirmPassword"] : [],
                })}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? "auth-password-error" : undefined}
                placeholder="Enter your password"
                className="auth-input pr-16"
              />

              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                aria-pressed={showPassword}
                aria-label={showPassword ? "Приховати пароль" : "Показати пароль"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-white/40 hover:text-[#64d2ce]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {errors.password && <p id="auth-password-error" role="alert" className="text-xs text-red-300">{errors.password.message}</p>}
          </div>

          {isRegister && (
            <div key="confirm-password" className="auth-extra-field">
              <label htmlFor="auth-confirm" className="auth-label">
                Confirm password
              </label>
              <input
                id="auth-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                {...register("confirmPassword", {
                  required: "Підтвердьте пароль.",
                  validate: value => value === getValues("password") || "Паролі не збігаються.",
                })}
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={errors.confirmPassword ? "auth-confirm-error" : undefined}
                placeholder="Repeat your password"
                className="auth-input"
              />
              {errors.confirmPassword && <p id="auth-confirm-error" role="alert" className="text-xs text-red-300">{errors.confirmPassword.message}</p>}
            </div>
          )}

          {!isRegister && (
            <div className="flex justify-end">
              <button
                type="button"
                className="text-xs text-[#64d2ce] transition-colors hover:text-[#a1f1e9] pr-2"
              >
                Forgot password?
              </button>
            </div>
          )}

          {errors.root?.server && (
            <p role="alert" className="text-xs text-red-300">{errors.root.server.message}</p>
          )}

          <button type="submit" className="auth-submit mt-5" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isRegister ? "Create account" : "Enter your universe"}
            <span aria-hidden="true">→</span>
          </button>
        </form>
      </div>
    </section>
  );
}
