export type Command = {
  name: string;
  // A returned number becomes the exit code; nothing means success.
  run: (args: string[]) => Promise<number | void> | number | void;
};
