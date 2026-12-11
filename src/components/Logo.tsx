import { imgSrc } from "@/lib/images";

// The Furtu logo: the Cut Bean mark (version 03A "F Key": a coffee bean leaning 24° right, its crease running tip to tip
// like a real bean, its right edge cut into the two level arms of an italic F, like the teeth of a key) and the hand-drawn
// lowercase wordmark. Generated geometry; the source is docs/brand/source/cut-bean.mjs (the mark) and build.mjs (the word).
// Brand colours (owner, 11 Dec): the bean is split along its crease into two halves. On light backgrounds (the whole admin):
// left (plain) half brand green #0c4a27, right (F-cut) half brand brown #7b4a2a, wordmark green. On dark backgrounds: left half
// cream #f2eee6, right half #a0683d, wordmark cream. The wordmark takes the text colour; the halves take --logo-left (default:
// the text colour) and --logo-right (default: the light-background brown). See .a-brand in admin.css.

// The mark, centred on (0, 0) in a 100-unit grid: the two halves of the bean either side of the crease, the right one with the cut
const BEAN = 'M13.653 -37.517L13.367 -37.326L13.04 -37.086L12.727 -36.835L12.428 -36.573L12.144 -36.3L11.874 -36.017L11.617 -35.725L11.296 -35.321L11.069 -35.007L10.855 -34.686L10.651 -34.357L10.397 -33.907L10.218 -33.561L9.993 -33.09L9.834 -32.73L9.633 -32.24L9.444 -31.739L9.264 -31.228L9.092 -30.707L8.885 -30.042L8.526 -28.805L7.668 -25.717L7.442 -24.939L7.201 -24.144L6.944 -23.331L6.724 -22.668L6.49 -21.994L6.241 -21.308L5.975 -20.609L5.69 -19.898L4.493 -17.049L3.53 -14.737L2.482 -12.191L1.539 -9.872L0.605 -7.549L-0.32 -5.223L-1.236 -2.893L-2.052 -0.793L-2.95 1.543L-3.839 3.883L-4.718 6.227L-5.675 8.809L-6.621 11.395L-7.471 13.75L-8.395 16.345L-9.118 18.403L-9.443 19.395L-9.734 20.362L-10.043 21.487L-10.314 22.575L-10.588 23.795L-10.826 24.963L-11.063 26.232L-11.55 28.967L-11.675 29.621L-11.804 30.248L-11.968 30.965L-12.115 31.534L-12.306 32.183L-12.482 32.697L-12.635 33.091L-12.757 33.378L-12.887 33.657L-13.025 33.929L-13.223 34.282L-13.383 34.539L-13.553 34.791L-13.735 35.039L-13.929 35.282L-14.136 35.521L-14.358 35.756L-14.595 35.989L-14.848 36.218L-15.118 36.446L-15.407 36.671L-15.612 36.822A30 40 24 0 1 13.653 -37.517ZM15.612 -36.822L15.407 -36.671L15.118 -36.446L14.848 -36.218L14.595 -35.989L14.358 -35.756L14.136 -35.521L13.929 -35.282L13.735 -35.039L13.553 -34.791L13.383 -34.539L13.223 -34.282L13.025 -33.929L12.887 -33.657L12.757 -33.378L12.635 -33.091L12.482 -32.697L12.306 -32.183L12.115 -31.534L11.968 -30.965L11.804 -30.248L11.675 -29.621L11.55 -28.967L11.063 -26.232L10.826 -24.963L10.588 -23.795L10.314 -22.575L10.043 -21.487L9.734 -20.362L9.443 -19.395L9.118 -18.403L8.395 -16.345L7.471 -13.75L6.621 -11.395L5.675 -8.809L4.718 -6.227L3.839 -3.883L2.95 -1.543L2.052 0.793L1.236 2.893L0.32 5.223L-0.605 7.549L-1.539 9.872L-2.482 12.191L-3.53 14.737L-4.493 17.049L-5.69 19.898L-5.975 20.609L-6.241 21.308L-6.49 21.994L-6.724 22.668L-6.944 23.331L-7.201 24.144L-7.442 24.939L-7.668 25.717L-8.526 28.805L-8.885 30.042L-9.092 30.707L-9.264 31.228L-9.444 31.739L-9.633 32.24L-9.834 32.73L-9.993 33.09L-10.218 33.561L-10.397 33.907L-10.651 34.357L-10.855 34.686L-11.069 35.007L-11.296 35.321L-11.617 35.725L-11.874 36.017L-12.144 36.3L-12.428 36.573L-12.727 36.835L-13.04 37.086L-13.367 37.326L-13.653 37.517A30 40 24 0 0 26.506 14.121L26.506 14.121L18.326 7.829L17.946 7.516L17.599 7.187L17.286 6.841L17.005 6.48L16.757 6.102L16.543 5.707L16.361 5.297L16.212 4.87L16.097 4.427L16.014 3.967L15.965 3.492L15.948 3L15.948 -0.8L15.963 -1.151L16.009 -1.472L16.086 -1.763L16.192 -2.022L16.33 -2.251L16.498 -2.45L16.697 -2.618L16.926 -2.756L17.186 -2.862L17.476 -2.939L17.797 -2.985L18.148 -3L22.648 -3L22.856 -3.009L23.045 -3.036L23.217 -3.081L23.37 -3.144L23.506 -3.226L23.623 -3.325L23.722 -3.442L23.804 -3.578L23.867 -3.731L23.912 -3.903L23.939 -4.092L23.948 -4.3L23.948 -9.7L23.939 -9.908L23.912 -10.097L23.867 -10.269L23.804 -10.422L23.722 -10.558L23.623 -10.675L23.506 -10.774L23.37 -10.856L23.217 -10.919L23.045 -10.964L22.856 -10.991L22.648 -11L16.148 -11L15.797 -11.015L15.476 -11.061L15.186 -11.137L14.926 -11.244L14.697 -11.382L14.498 -11.55L14.33 -11.749L14.192 -11.978L14.086 -12.237L14.009 -12.528L13.963 -12.849L13.948 -13.2L13.948 -14.8L13.963 -15.151L14.009 -15.472L14.086 -15.762L14.192 -16.022L14.33 -16.251L14.498 -16.45L14.697 -16.618L14.926 -16.756L15.186 -16.863L15.476 -16.939L15.797 -16.985L16.148 -17L28.648 -17L28.856 -17.009L29.045 -17.036L29.217 -17.081L29.37 -17.144L29.506 -17.226L29.623 -17.325L29.722 -17.442L29.804 -17.578L29.867 -17.731L29.912 -17.903L29.939 -18.092L29.948 -18.3L29.948 -20.551A30 40 24 0 0 15.612 -36.822Z';
const WORD = [
  'M10 60V16A12 12 0 0 1 22 4H28M0 20H24',
  'M40 16V44A12 12 0 0 0 64 44M64 16V60',
  'M86 60V16M86 32A12 12 0 0 1 98 20H102',
  'M122 6V44A12 12 0 0 0 134 56H138M114 20H136',
  'M152 16V44A12 12 0 0 0 176 44M176 16V60',
].join('');


/** Draws the logo; screen readers hear the short name. 'orbits' is the old emblem's setting and now draws the same as 'mark'. */
// the two halves, as separate shapes: the first subpath is the left (plain) half, the second the right half with the F cut
const [LEFT, RIGHT] = BEAN.split(/Z(?=M)/);
const BEAN_LEFT = `${LEFT}Z`;
const BEAN_RIGHT = RIGHT;

export default function Logo({ style = 'mark', name, image, className }: { style?: string; name: string; image?: string; className?: string }) {
  if (style === 'text' || (style === 'image' && !image)) return <>{name}</>;
  if (style === 'image') return <img className={className ? `logo logo--image ${className}` : 'logo logo--image'} src={imgSrc(image ?? "")} alt={name} />;
  const mark = style === 'mark' || style === 'orbits';
  // lockup: the bean as tall as the word (61 units), 20 units of air between their boxes, both on one centre line
  return (
    <svg className={className ? `logo ${className}` : 'logo'} viewBox={mark ? '-86 -1.5 267 62' : '0 -1 181 61'} role="img" aria-label={name} focusable="false">
      {mark && (
        <g transform="translate(-60 29.5) scale(0.8)">
          <path d={BEAN_LEFT} style={{ fill: 'var(--logo-left, currentColor)', transition: 'fill .4s' }} />
          <path d={BEAN_RIGHT} style={{ fill: 'var(--logo-right, #7b4a2a)', transition: 'fill .4s' }} />
        </g>
      )}
      <path d={WORD} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="butt" strokeLinejoin="miter" />
    </svg>
  );
}
