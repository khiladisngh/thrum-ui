"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";

import { cn } from "@/lib/utils";
import { FAST, INSTANT, useReducedMotion } from "@/registry/thrum/lib/thrum-motion";
import { Alert, AlertDescription, AlertTitle } from "@/registry/thrum/ui/alert";
import { Button } from "@/registry/thrum/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/thrum/ui/card";
import { Checkbox } from "@/registry/thrum/ui/checkbox";
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/thrum/ui/field";
import { Form } from "@/registry/thrum/ui/form";
import { Link } from "@/registry/thrum/ui/link";
import { PasswordInput } from "@/registry/thrum/ui/password-input";
import { Separator } from "@/registry/thrum/ui/separator";

/** What the form hands to `onSubmit`. */
export type SignInValues = { email: string; password: string; remember: boolean };

/** What `onSubmit` returns: an error message to show, or nothing when the sign-in went through. */
export type SignInResult = string | null | undefined | void;

/** Every word the form prints, for translation. */
export type SignInLabels = {
  email: string;
  password: string;
  remember: string;
  forgotPassword: string;
  submit: string;
  divider: string;
  signUpPrompt: string;
  signUp: string;
  errorTitle: string;
  missingEmail: string;
  invalidEmail: string;
  missingPassword: string;
  unexpected: string;
};

const LABELS: SignInLabels = {
  email: "Email",
  password: "Password",
  remember: "Remember me",
  forgotPassword: "Forgot password?",
  submit: "Sign in",
  divider: "or",
  signUpPrompt: "No account yet?",
  signUp: "Create one",
  errorTitle: "Could not sign in",
  missingEmail: "Enter your email address.",
  invalidEmail: "Enter an email address like name@example.com.",
  missingPassword: "Enter your password.",
  unexpected: "Something went wrong. Try again.",
};

export type SignInFormProps = {
  /** Called with the values once the fields pass their checks. Return an error message to show it, or a promise of one; the button shows a spinner while the promise is pending. */
  onSubmit?: (values: SignInValues) => SignInResult | Promise<SignInResult>;
  /** An error the parent holds, shown above the fields. A message returned by `onSubmit` takes its place. */
  error?: string | null;
  /** The heading. */
  title?: string;
  /** A line under the heading. */
  description?: string;
  /** The level of the heading, to fit the page's outline. */
  headingLevel?: 1 | 2 | 3;
  /** The email address the field starts with. */
  defaultEmail?: string;
  /** Show the Remember me box. */
  rememberMe?: boolean;
  /** Whether the Remember me box starts ticked. */
  defaultRemember?: boolean;
  /** Where the Forgot password link goes. Without it there is no link. */
  forgotPasswordHref?: string;
  /** Where the sign-up link goes. Without it there is no footer. */
  signUpHref?: string;
  /** Buttons for other ways in, under a divider. Use `SignInFormProvider`. */
  providers?: ReactNode;
  /** Replace any of the words the form prints. */
  labels?: Partial<SignInLabels>;
  /** Play the toggle sound on the Remember me box and the error sound when a sign-in fails, if the visitor has sound on. */
  sound?: boolean;
  /** Size it with classes. It is at most 384 pixels wide and fills narrower containers. */
  className?: string;
};

/**
 * A sign-in card: email and password with their checks, Remember me, a forgot-password link, a submit button that shows
 * a spinner while `onSubmit` works, an error region, other ways in under a divider, and a sign-up link.
 * It makes no network call: `onSubmit` does the work and returns the message to show when it fails.
 */
export function SignInForm({
  onSubmit,
  error = null,
  title = "Sign in",
  description,
  headingLevel = 2,
  defaultEmail,
  rememberMe = true,
  defaultRemember = false,
  forgotPasswordHref,
  signUpHref,
  providers,
  labels,
  sound = true,
  className,
}: SignInFormProps) {
  const words = { ...LABELS, ...labels };
  const reduced = useReducedMotion();
  const Heading = `h${headingLevel}` as "h2";
  const [remember, setRemember] = useState(defaultRemember);
  const [pending, setPending] = useState(false);
  // Each failed attempt gets its own number, so the same message twice still appears, sounds and is read again.
  const [failure, setFailure] = useState<{ message: string; attempt: number } | null>(null);
  const shown = failure?.message ?? error;

  const submit = async (values: Record<string, unknown>) => {
    if (pending) return;
    setFailure(null);
    setPending(true);
    let message: SignInResult;
    try {
      message = await onSubmit?.({ email: String(values.email ?? "").trim(), password: String(values.password ?? ""), remember });
    } catch {
      message = words.unexpected;
    }
    setPending(false);
    if (message) setFailure((before) => ({ message, attempt: (before?.attempt ?? 0) + 1 }));
  };

  return (
    <Card data-slot="sign-in-form" className={cn("w-full max-w-sm gap-6 py-6", className)}>
      <CardHeader className="px-6">
        <CardTitle>
          <Heading className="text-lg leading-6 font-semibold [overflow-wrap:anywhere]">{title}</Heading>
        </CardTitle>
        {description && <CardDescription className="[overflow-wrap:anywhere]">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="grid gap-5 px-6">
        <Form aria-label={title} aria-busy={pending || undefined} onFormSubmit={submit} className="gap-4">
          {shown && (
            <motion.div
              key={failure?.attempt ?? "error"}
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? INSTANT : FAST}
            >
              <Alert variant="destructive" urgent sound={sound} data-slot="sign-in-form-error">
                <AlertTitle>{words.errorTitle}</AlertTitle>
                <AlertDescription>{shown}</AlertDescription>
              </Alert>
            </motion.div>
          )}
          <Field name="email">
            <FieldLabel>{words.email}</FieldLabel>
            <FieldControl type="email" required autoComplete="username" spellCheck={false} autoCapitalize="none" defaultValue={defaultEmail} />
            <FieldError match="valueMissing">{words.missingEmail}</FieldError>
            <FieldError match="typeMismatch">{words.invalidEmail}</FieldError>
          </Field>
          <Field name="password">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <FieldLabel>{words.password}</FieldLabel>
              {forgotPasswordHref && (
                <Link href={forgotPasswordHref} variant="subtle" className="text-sm">
                  {words.forgotPassword}
                </Link>
              )}
            </div>
            <FieldControl render={<PasswordInput />} required />
            <FieldError match="valueMissing">{words.missingPassword}</FieldError>
          </Field>
          {rememberMe && (
            <label className="flex w-fit items-start gap-2 text-sm leading-5">
              <span className="flex h-5 items-center">
                <Checkbox checked={remember} onCheckedChange={setRemember} sound={sound} />
              </span>
              {words.remember}
            </label>
          )}
          <Button type="submit" loading={pending} className="w-full">
            {words.submit}
          </Button>
        </Form>
        {providers && (
          <>
            <Separator>{words.divider}</Separator>
            <div data-slot="sign-in-form-providers" className="grid gap-2">
              {providers}
            </div>
          </>
        )}
      </CardContent>
      {signUpHref && (
        <CardFooter className="flex-wrap justify-center gap-x-1 gap-y-0 px-6 text-sm text-muted-foreground">
          {words.signUpPrompt}
          <Link href={signUpHref} className="font-medium">
            {words.signUp}
          </Link>
        </CardFooter>
      )}
    </Card>
  );
}

export type SignInFormProviderProps = ComponentProps<"button"> & {
  /** A neutral glyph before the text, drawn with `currentColor`. */
  icon?: ReactNode;
};

/** One other way in: a full-width outline button with a glyph and its text, such as "Continue with single sign-on". */
export function SignInFormProvider({ icon, className, children, ...props }: SignInFormProviderProps) {
  return (
    <Button data-slot="sign-in-form-provider" variant="outline" className={cn("w-full [&_svg]:size-4 [&_svg]:flex-none", className)} {...props}>
      {icon}
      <span className="truncate">{children}</span>
    </Button>
  );
}
