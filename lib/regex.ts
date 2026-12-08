/** Escape text for use inside a RegExp (e.g. a MongoDB $regex search). */
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
