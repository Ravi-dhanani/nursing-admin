import Parse from "@/app/components/parse";

export type UserType = {
  objectId: string;

  a1_name: string;
  a2_email_address: string;
  a3_phone_number: string;
  a4_city: string;

  a9_device_id: string;
  a10_web_id: string;

  b1_device_model: string;
  b2_sdk_api_level: number;
  b3_device_brand: string;
  b4_os_version: string;

  createdAt: string;
  updatedAt: string;
};

export async function POST(req: Request) {
  try {
    const { mobile, webId } = await req.json();

    if (!mobile) {
      return Response.json(
        { success: false, message: "Mobile number is required" },
        { status: 400 },
      );
    }

    const User = Parse.Object.extend("Users");
    const query = new Parse.Query(User);

    query.equalTo("a3_phone_number", mobile);

    const existingUser = await query.first();

    if (!existingUser) {
      const newUser = new User();

      newUser.set("a3_phone_number", mobile);
      newUser.set("a10_web_id", null);

      const savedUser = await newUser.save();

      return Response.json({
        success: true,
        isNewUser: true,
        message: "User created successfully",
        data: savedUser.toJSON(),
      });
    } else {
      const existingWebId = existingUser.get("a10_web_id");
      if (!existingWebId || !existingWebId.trim()) {
        existingUser.set("a10_web_id", webId);
        await existingUser.save();
      } else if (existingWebId !== webId) {
        return Response.json(
          {
            success: false,
            message: "You are already logged in on another device",
          },
          { status: 403 },
        );
      }
    }

    return Response.json({
      success: true,
      isNewUser: false,
      message: "Login successful",
      data: existingUser.toJSON(),
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      { success: false, message: "Something went wrong" },
      { status: 500 },
    );
  }
}

// import Parse from "@/app/components/parse";

// export async function POST(req: Request) {
//   try {
//     const { mobile, webId } = await req.json();

//     if (!mobile || !webId) {
//       return Response.json(
//         {
//           success: false,
//           message: "Mobile number and device ID are required",
//         },
//         { status: 400 },
//       );
//     }

//     const User = Parse.Object.extend("Users");
//     const query = new Parse.Query(User);

//     query.equalTo("a3_phone_number", mobile);

//     const existingUser = await query.first();

//     if (!existingUser) {
//       return Response.json(
//         {
//           success: false,
//           message: "User not found",
//         },
//         { status: 404 },
//       );
//     }

//     // Get existing Web ID
//     const existingWebId = existingUser.get("a10_web_id");

//     // If Web ID is empty, save current device ID
//     if (!existingWebId || !existingWebId.trim()) {
//       existingUser.set("a10_web_id", webId);
//       await existingUser.save();
//     } else if (existingWebId !== webId) {
//       return Response.json(
//         {
//           success: false,
//           message: "You are already logged in on another device",
//         },
//         { status: 403 },
//       );
//     }

//     return Response.json({
//       success: true,
//       message: "Login successful",
//       data: existingUser.toJSON(),
//     });
//   } catch (error) {
//     console.error("Sign-in API Error:", error);

//     return Response.json(
//       {
//         success: false,
//         message: "Something went wrong",
//       },
//       { status: 500 },
//     );
//   }
// }
