import Parse from "@/app/components/parse";

export async function POST(req: Request) {
  try {
    const { objectId } = await req.json();

    if (!objectId) {
      return Response.json(
        { success: false, message: "objectId is required" },
        { status: 400 },
      );
    }

    const User = Parse.Object.extend("Users");
    const query = new Parse.Query(User);

    const user = await query.get(objectId);

    user.set("a10_web_id", null);

    await user.save();

    return Response.json({
      success: true,
      message: "a10_web_id cleared successfully",
    });
  } catch (error) {
    console.error("Logout API Error:", error);

    return Response.json(
      { success: false, message: "Logout failed" },
      { status: 500 },
    );
  }
}
