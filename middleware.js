const multer = require("multer")
const path = require("path");
const jwt = require("jsonwebtoken")

function schemasValidate(schema){
    return function(req, res, next){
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

const fileFilter = (req, file, cb) => {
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
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },



  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, uniqueName + path.extname(file.originalname));
  }
});

function fileMiddleware(req, res, next){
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

async function authMiddleware(req, res, next) {
    const auth = req.headers["authorization"]
    if(!auth) return res.status(401).json({status: "error", message: "токен отсутствует"})
    const token = auth.split(' ')[1]
    

    
    try{
      const result = jwt.verify(token, process.env.JWT_SECRERT)
      req.user = result
      
      next()
    }
    catch(e){
       return res.status(403).json({ status: "error", message: "Токен невалиден или просрочен" });
    }
}

module.exports = {
    schemasValidate,
    upload,
    fileMiddleware,
    authMiddleware
}