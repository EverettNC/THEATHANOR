/** Strip paste junk. Never log the key. */

export function cleanKey(raw: string) {
  let k = raw.replace(/^\uFEFF/, "").trim();
  k = k.replace(/^["']+|["']+$/g, "").trim();
  k = k.replace(/^Bearer\s+/i, "").trim();
  k = k.replace(/[\r\n\t\u200b\u200c\u200d]/g, "");
  return k;
}

export function keyShape(raw: string) {
  const k = cleanKey(raw);
  if (!k) return "No key in this lane.";
  const prefix = k.startsWith("nvapi-")
    ? "Looks like a NVIDIA NIM key (nvapi-)."
    : k.startsWith("sk-")
      ? "Looks like an OpenAI-style key. Wrong box unless this lane is OpenAI."
      : "Does not start with nvapi-. NVIDIA NIM keys from build.nvidia.com do.";
  return `${k.length} characters. ${prefix}`;
}
