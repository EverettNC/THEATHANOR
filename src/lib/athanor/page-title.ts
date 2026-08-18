export function pageTitle(page: string) {
  return `${page} · THE ATHANOR`;
}

export function pageHead(page: string) {
  return {
    head: () => ({
      meta: [{ title: pageTitle(page) }],
    }),
  };
}
