"use client";

import { useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { play } from "@/registry/thrum/lib/thrum-sound";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, type InputGroupSize } from "@/registry/thrum/ui/input-group";
import { EyeIcon } from "@/registry/thrum/icons/eye";
import { EyeOffIcon } from "@/registry/thrum/icons/eye-off";

export type PasswordInputProps = Omit<ComponentProps<"input">, "type" | "size"> & {
  /** `sm` is 28 pixels tall, `md` 32, `lg` 40. */
  size?: InputGroupSize;
  /** Whether the password is readable, when the parent holds that state. Use it with `onVisibleChange`. */
  visible?: boolean;
  /** Whether the password starts readable, when the field holds that state itself. */
  defaultVisible?: boolean;
  /** Called with the new state when the show button is pressed, and with `false` when the form is submitted. */
  onVisibleChange?: (visible: boolean) => void;
  /** Show a four-step strength meter under the field, scored by `passwordStrength()`. */
  strength?: boolean;
  /** Say so under the field while Caps Lock is on and the field has the focus. */
  capsLockNotice?: boolean;
  /** Play a soft toggle sound when showing or hiding the password, if the visitor has sound on. */
  sound?: boolean;
};

const KINDS = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/];
const WORDS = ["", "Weak", "Fair", "Good", "Strong"];
const STEPS = [1, 2, 3, 4];

/**
 * A rough score from 0 to 4, from length and variety alone. 0 is empty. Under 8 characters, or fewer than 5 different ones, is 1.
 * From there one point each for 12 characters, for 16, and for three kinds out of lower case, upper case, digits and symbols.
 * It knows no dictionary and no breach list: use it as a nudge, and check the password properly on the server.
 */
export function passwordStrength(value: string): number {
  if (!value) return 0;
  if (value.length < 8 || new Set(value).size < 5) return 1;
  const kinds = KINDS.filter((kind) => kind.test(value)).length;
  return Math.min(4, 1 + Number(value.length >= 12) + Number(value.length >= 16) + Number(kinds >= 3));
}

/**
 * A password field with a button that shows and hides what was typed. It is a native `<input>`, so password managers fill it.
 * The component keeps the score and never the password: nothing is logged, stored or sent.
 */
export function PasswordInput({
  size,
  visible,
  defaultVisible = false,
  onVisibleChange,
  strength = false,
  capsLockNotice = true,
  sound = true,
  className,
  value,
  defaultValue,
  disabled,
  autoComplete = "current-password",
  onChange,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: PasswordInputProps) {
  const [shown, setShown] = useState(defaultVisible);
  const readable = visible ?? shown;
  const [typedScore, setTypedScore] = useState(() => passwordStrength(String(defaultValue ?? "")));
  const score = value !== undefined ? passwordStrength(String(value)) : typedScore;
  const [caps, setCaps] = useState(false);

  const show = (next: boolean) => {
    setShown(next);
    onVisibleChange?.(next);
  };

  return (
    <div data-slot="password-input" className={cn("grid w-full min-w-0 gap-1.5", className)}>
      <InputGroup size={size}>
        <InputGroupInput
          type={readable ? "text" : "password"}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          autoComplete={autoComplete}
          // A readable password is still not a word: keep it away from spell checkers and autocorrect.
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          onChange={(event) => {
            setTypedScore(passwordStrength(event.target.value));
            onChange?.(event);
          }}
          onKeyDown={(event) => {
            setCaps(event.getModifierState("CapsLock"));
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            setCaps(event.getModifierState("CapsLock"));
            onKeyUp?.(event);
          }}
          onBlur={(event) => {
            setCaps(false);
            onBlur?.(event);
          }}
          {...props}
        />
        <InputGroupAddon>
          <InputGroupButton
            aria-label={readable ? "Hide password" : "Show password"}
            aria-pressed={readable}
            disabled={disabled}
            sound={false}
            onClick={(event) => {
              const next = !readable;
              if (sound) play(next ? "toggleOn" : "toggleOff");
              // A form sent while the password is readable would let the browser remember it as plain text.
              if (!readable) event.currentTarget.form?.addEventListener("submit", () => show(false), { once: true });
              show(next);
            }}
          >
            {/* Struck through while the password is hidden, so the two states differ in shape. */}
            {readable ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {strength && (
        <div data-slot="password-input-strength" className={cn("flex items-center gap-2", disabled && "opacity-50")}>
          <div role="meter" aria-label="Password strength" aria-valuemin={0} aria-valuemax={4} aria-valuenow={score} aria-valuetext={WORDS[score] || "No password"} className="grid h-1 flex-1 grid-cols-4 gap-1">
            {STEPS.map((step) => (
              <span
                key={step}
                className={cn("rounded-[calc(var(--radius)*9999)] transition-[background-color] duration-150 ease-out motion-reduce:transition-none", step <= score ? "bg-foreground" : "bg-border")}
              />
            ))}
          </div>
          {/* The word carries the state, so it never rests on how many steps are filled. It is announced when it changes. */}
          <span aria-live="polite" className="w-12 flex-none text-end text-xs leading-4 text-muted-foreground">
            {score > 0 && <span className="sr-only">Password strength: </span>}
            {WORDS[score]}
          </span>
        </div>
      )}
      {capsLockNotice && (
        // Always in the page, so a screen reader notices when it gets its text.
        <p data-slot="password-input-notice" aria-live="polite" className={caps ? "text-xs leading-4 font-medium text-foreground" : "sr-only"}>
          {caps ? "Caps Lock is on" : ""}
        </p>
      )}
    </div>
  );
}
