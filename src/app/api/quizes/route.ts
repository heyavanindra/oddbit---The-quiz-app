export async function GET() {
  return Response.json(
    { error: "The quiz catalog API is not implemented yet." },
    { status: 501 },
  );
}
