export const categoryKeys = {
  all: ["categories"] as const,

  lists: () => [...categoryKeys.all, "list"] as const,

  list: (userId: string) =>
    [...categoryKeys.lists(), userId] as const,
};