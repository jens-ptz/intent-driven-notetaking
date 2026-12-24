/** A title of exactly `length` characters that reads as words, so it wraps. */
export function titleOfLength(length) {
  return 'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim'
    .padEnd(length, ' veniam')
    .slice(0, length)
    .replace(/ $/, 'x');
}
