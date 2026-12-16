import { csvFileSchema } from "../quiz-settings.schema";

export async function readImportBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) return request.json();

  const form = await request.formData();
  const file = csvFileSchema.parse(form.get("file"));
  return {
    csv: await file.text(),
    name: form.get("name"),
    coverImage: form.get("coverImage"),
    access: form.get("access"),
    timeLimitMinutes: form.get("timeLimitMinutes"),
  };
}
