import { NextFunction } from "express";
import { Request, Response } from "express";
import multer from "multer"
import path from "path"
import jwt from "jsonwebtoken"
import z from "zod"
import { User } from "./types"
function schemasValidate(schema: z.ZodType){
    return function(req: Request, res: Response, next: NextFunction){
        const data = schema.safeParse(req.body)
        
        if(!data.success){
            const firstErrorMessage = data.error.issues[0].message
            return res.json({
                status:"error",
                message: firstErrorMessage
            })
        }
        req.body = data.data; 

        next()
    }
}

const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = /jpeg|jpg|png|webp/;

  const ext = path.extname(file.originalname).toLowerCase();
  const mimetype = file.mimetype;

  const isValidExt = allowedTypes.test(ext);
  const isValidMime = allowedTypes.test(mimetype);

  if (isValidExt && isValidMime) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed!"));
  }
};

const storage = multer.diskStorage({
  destination: (req: Request, file, cb) => {
    cb(null, "uploads/");
  },



  filename: (req: Request, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, uniqueName + path.extname(file.originalname));
  }
});

function fileMiddleware(req: Request, res: Response, next: NextFunction){
    if(!req.file){
        return res.json({status: "error", message: "вы не добавили файл"})
    }
    next()
}


const upload = multer({
  storage,

  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB
  },

  fileFilter
});

async function authMiddleware(req: Request, res: Response, next: NextFunction) {
    const auth = req.headers["authorization"] as string
    if(!auth) return res.status(401).json({status: "error", message: "токен отсутствует"})
    const token: string = auth.split(' ')[1]
    

    
    try{
      const result = jwt.verify(token, process.env.JWT_SECRET as string) as User
      req.user = result
      
      next()
    }
    catch(e){
       return res.status(403).json({ status: "error", message: "Токен невалиден или просрочен" });
    }
}

export {
    schemasValidate,
    upload,
    fileMiddleware,
    authMiddleware
}