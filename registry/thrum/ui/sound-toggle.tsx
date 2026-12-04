"use client";

import { useSound } from "@/registry/thrum/lib/thrum-sound";
import { Toggle, type ToggleProps } from "@/registry/thrum/ui/toggle";
import { VolumeIcon } from "@/registry/thrum/icons/volume";
import { VolumeOffIcon } from "@/registry/thrum/icons/volume-off";

export type SoundToggleProps = Omit<ToggleProps, "pressed" | "defaultPressed" | "sound" | "value">;

/**
 * The visitor's switch for the library's interface sounds. Sound is off until someone turns it on here;
 * the choice is saved in the browser and shared by every component and every sound toggle on the page.
 * With no children it is a square icon button named "Sound". Children become a label beside the icon.
 */
export function SoundToggle({ children, onPressedChange, "aria-label": ariaLabel, ...props }: SoundToggleProps) {
  // False on the server and in the first client render, then the saved choice.
  const { enabled, setEnabled } = useSound();
  return (
    <Toggle
      data-slot="sound-toggle"
      pressed={enabled}
      // Turning sound on plays the "on" clicks itself, so the toggle adds none of its own.
      sound={false}
      onPressedChange={(pressed, details) => {
        setEnabled(pressed);
        onPressedChange?.(pressed, details);
      }}
      aria-label={ariaLabel ?? (children ? undefined : "Sound")}
      {...props}
    >
      {/* Waves when it is on, struck through when it is off: the state does not rest on the fill colour. */}
      {enabled ? <VolumeIcon size={16} /> : <VolumeOffIcon size={16} />}
      {children}
    </Toggle>
  );
}
