import type { SVGProps } from "react";

export function IeeeDiamondIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M24 3L45 24L24 45L3 24L24 3Z"
        fill="currentColor"
      />
      <path
        d="M15.5 23.5C15.5 18.8 19.3 15 24 15C26.7 15 29.1 16.2 30.7 18.2L27.9 20.5C27 19.3 25.6 18.6 24 18.6C21.3 18.6 19.1 20.8 19.1 23.5C19.1 24.7 19.5 25.8 20.2 26.6L17.5 29.2C16.2 27.7 15.5 25.7 15.5 23.5Z"
        fill="#FAF6F3"
      />
      <path
        d="M21 24C21 22.3 22.3 21 24 21C25.7 21 27 22.3 27 24C27 25.7 25.7 27 24 27C22.3 27 21 25.7 21 24Z"
        fill="#FAF6F3"
      />
      <path
        d="M32.5 24.5C32.5 29.2 28.7 33 24 33C21.3 33 18.9 31.8 17.3 29.8L20.1 27.5C21 28.7 22.4 29.4 24 29.4C26.7 29.4 28.9 27.2 28.9 24.5C28.9 23.3 28.5 22.2 27.8 21.4L30.5 18.8C31.8 20.3 32.5 22.3 32.5 24.5Z"
        fill="#FAF6F3"
      />
    </svg>
  );
}

export function ArrowUpRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="square"
      strokeLinejoin="miter"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path d="M7 17L17 7" />
      <path d="M8 7H17V16" />
    </svg>
  );
}
