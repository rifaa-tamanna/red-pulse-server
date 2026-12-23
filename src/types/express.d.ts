
// import type { auth } from "../config/auth.ts";
// import type { IUser } from "../modules/users/user.model.ts";
// import type { WithId } from "mongodb";

// declare global {
//   namespace Express {
//     interface Request {
//       authSession?: typeof auth.$Infer.Session;
//       currentUser?: WithId<IUser>;
//     }
//   }
// }

// export {};


declare global {
  namespace Express {
    interface Request {
      authSession?: any;
      currentUser?: any;
    }
  }
}

export { };