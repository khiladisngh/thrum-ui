// Generated from icons/ by scripts/build-icons.mjs. Edit the SVG, not this file.
import { Icon, type IconProps } from "./icon";

export function RadarIcon(props: IconProps) {
  return (
    <Icon defaultAnimate="spin" motionChoreography="needle-sweep" {...props}>
      <g data-icon-part="0">
        <circle cx="12" cy="12" r="9.75" />
      </g>
      <g data-icon-part="1">
        <path d="M12 6.75A5.25 5.25 0 1 0 17.25 12" />
      </g>
      <g data-icon-part="2">
        <path d="M12 12L18.75 5.25" />
      </g>
      <g data-icon-part="3">
        <circle cx="12" cy="12" r="0.75" />
      </g>
      <g data-icon-part="4">
        <path d="M12 2.25V4.5M12 19.5V21.75M2.25 12H4.5M19.5 12H21.75" />
      </g>
    </Icon>
  );
}
