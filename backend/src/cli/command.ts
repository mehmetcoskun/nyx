export type Command = {
  name: string;
  run: (args: string[]) => Promise<void> | void;
};
