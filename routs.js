
const express = require("express")
const router = express.Router()

const controllers = require("./controllers.js")
const middleware = require("./middleware.js")
const schemas = require("./schemas.js")


// АВТОРИЗАЦИЯ //

router.post("/auth/register",
    middleware.upload.single('avatar'),
    middleware.fileMiddleware,
    middleware.schemasValidate(schemas.register),
    controllers.registerController)

router.post("/auth/login",
    middleware.schemasValidate(schemas.login),
    controllers.loginController
)

router.get("/auth/me",
    middleware.authMiddleware,
    controllers.meController)

router.get("/auth/refresh",
    controllers.refreshController)

router.post("/posts/upload_post",
    middleware.authMiddleware,
    middleware.schemasValidate(schemas.post),
    controllers.uploadPostController
)

router.put("/posts/update_post/:id",
    middleware.authMiddleware,
    middleware.schemasValidate(schemas.post),
    controllers.updatePostController
)

router.delete("/posts/delete_post/:id",
    middleware.authMiddleware,
    controllers.deletePostController)

router.get("/posts/get_posts",
    controllers.getPostsController
)
router.get("/posts/get_post/:id",
    controllers.getPostController
)

router.get("/posts/search_post",
    controllers.searchPostController
)

router.post("/comments/upload_comment/:id",
    middleware.authMiddleware,
    controllers.uploadCommentController
)

router.delete("/comments/delete_comment/:id",
    middleware.authMiddleware,
    controllers.deleteCommentController
)

router.get("/comments/get_comments/:id",
    controllers.getCommentsController
)

router.post("/auth/logout", controllers.logOutController)
module.exports = router