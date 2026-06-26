const services = require("./services")
const { z } = require("zod")
async function registerController(req, res){
    try{
        const imgPath = req.file.filename
        const userDate = req.body

        const {user, access, refresh} = await services.registerService(
            userDate,
            imgPath
        )
        res.cookie("refresh", refresh, {
             httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        return res.json({status: "ok", user: user, access: access})
    }
    catch(e){
        if (e.message === 'EMAIL_ALREADY_EXISTS') return res.status(409).json({ message: 'Email занят' });
        if (e.message === 'NAME_ALREADY_EXISTS') return res.status(409).json({ message: 'Имя занято' });
        console.error(e)
        return res.status(500).json({ message: 'Ошибка сервера' });
    }
    
    
}

async function loginController(req, res){
    try{
        const loginData = req.body

        const { user, access, refresh} = await services.loginService(loginData)

        res.cookie("refresh", refresh, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        return res.json({status: "ok", user: user, access: access})
    }
    catch(e){
        if(e.message === "INCORECT_DATA") return res.json({status: "error", message: "неправильное имя или пароль"})
        console.error(e)
         return res.status(500).json({ message: 'Ошибка сервера' });
    }
}

async function meController(req, res){
    try{
        userId = req.user.id
        
        const user = await services.meService(userId)

        if(!user){
            return res.status(404).json({ status: "error", message: "Пользователь не найден" });
        }
        return res.json({ status: "ok", user });
    }
    catch(e){
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
   
}

async function refreshController(req, res){
    const refreshToken = req.cookies.refresh

    if(!refreshToken){
        return res.status(401).json({ status: "error", message: "Рефреш токен отсутствует" })
    }
    try{
        const { access, refresh } = await services.refreshService(refreshToken);
         res.cookie("refresh", refresh, {
            httpOnly: true,
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

       
        return res.json({ status: "ok", acces: access });
    }
    catch(e){
         if (e.message === "TOKEN_NOT_FOUND" || e.message === "TOKEN_EXPIRED") {
            // Если токен взломан или протух — заставляем юзера логиниться заново
            return res.status(401).json({ status: "error", message: "Сессия истекла. Войдите заново" });
        }
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    
    }
}


async function uploadPostController(req, res) {
    try{
         const post = req.body
        const id = req.user.id

        const newPost = await services.uploadPostService(post, id)
        return res.json({status:"ok", message:"пост опубликован", post: newPost})
    }
    catch(e){
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
   

    
}

async function updatePostController(req, res) {
    try{
        const author_id = req.user.id
        const post_id = req.params.id
        if(isNaN(post_id) || post_id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });

        const updatedPost = await services.updatePostService(post_id, author_id, req.body)

        return res.json({status: "ok", message: "пост обновлен", post: updatedPost})
    }
    catch(e){
        if (e.message === "POST_NOT_FOUND") return res.status(404).json({ status: "error", message: "Пост не найден" });
        if (e.message === "FORBIDDEN") return res.status(403).json({ status: "error", message: "Вы не можете редактировать чужой пост" });
        console.error(e)
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
   
}

async function deletePostController(req, res) {
    try{
        const post_id = req.params.id
        const author_id = req.user.id
        if(isNaN(post_id) || post_id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });

        const deletePost = await services.deletePostService(post_id, author_id)
        return res.json({status: "ok", message: "пост удален"})
    }
    catch(e){
        if (e.message === "POST_NOT_FOUND") return res.status(404).json({ status: "error", message: "Пост не найден" });
        if (e.message === "FORBIDDEN") return res.status(403).json({ status: "error", message: "Вы не можете удалить чужой пост" });
        console.error(e)
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }

}

async function getPostsController(req, res) {
    try{
        const page = parseInt(req.query.page, 10) || 1
        if(isNaN(page) || page <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });

        const posts = await services.getPostsService(page)

        return res.json({status: "ok", posts: posts})
    }
    catch(e){
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
    
}

async function getPostController(req, res) {
    try{
        const id = parseInt(req.params.id)
        if(isNaN(id) || id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });
        

        const post = await services.getPostService(id)

        return res.json({status:"ok", post: post})
    }
    catch(e){
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
    
}

async function searchPostController(req, res) {
    try{
        const search = req.query.search

        const schema = z.string().min(3).trim()

        const result = schema.safeParse(search)

        if(!result.success) return res.status(400).json({ 
                status: "error", 
                message: "Поисковый запрос должен быть непустой строкой" 
            });

        const cleanSearch = result.data

        const posts = await services.searchPostService(cleanSearch)

        return res.json({status: "ok", posts: posts})
        
    }
    catch(e){
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
}

async function uploadCommentController(req, res) {
    try{
        const author_id = req.user.id
        const post_id = parseInt(req.params.id, 10)
        if(isNaN(post_id) || post_id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });

        const text = req.body.text 
        const schema = z.string().min(1).trim()

        const result = schema.safeParse(text)

        if(!result.success) return res.status(400).json({ 
                status: "error", 
                message: "Коментарий должен быть непустой строкой" 
            });

        const cleanText = result.data

        const comment = await services.uploadCommentService(author_id, post_id, cleanText)

        return res.json({status: "ok", comment: comment})
    }
    catch(e){
        if(e.message === "POST_NOT_FOUND") return res.status(404).json({ status: "error", message: "Пост не найден" });
        console.error(e)
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
    
}

async function deleteCommentController(req, res){
    try{
        console.log(req.params.id)
        const commentId = parseInt(req.params.id, 10)
        console.log(commentId)
        if(isNaN(commentId) || commentId <= 0) return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });
        const comment = await services.deleteCommentService(req.user.id, commentId)
        return res.json({status: "ok", message: "коментарий удален"})
    }
    catch(e){
        if(e.message === "COMMENT_NOT_FOUND") return res.status(404).json({status: "error", message: "коментарий не найден"})
        if(e.message === "FORBIDDEN") return res.status(403).json({status: "error", message: "вы не можете удалить чужой коментарий"})
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
    
}

async function getCommentsController(req, res){
    try{
        const post_id = parseInt(req.params.id, 10)
        if(isNaN(post_id) || post_id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });
        const comments = await services.getCommentsService(post_id)
        return res.json({status: "ok", comments: comments})
    }
    catch(e){
        console.error(e)
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
    
}

async function logOutController(req, res) {
    try{
        const token = req.cookies.refresh
        if(!token) return res.status(401).json({status: "error", message: "токена нет"})
        const deleteToken = await services.logOutService(token)
        res.clearCookie("refresh", {
            httpOnly: true
        })
        return res.json({status: "ok", message: "вы выйшли из аккаунта"})
    }
    catch(e){
        if(e.message === "TOKEN_NOT_FOUND") return res.status(401).json({status: "error", message: "токен не найден"})
        console.error(e)
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
}
module.exports = {
    registerController,
    loginController,
    meController,
    refreshController,
    uploadPostController,
    updatePostController,
    deletePostController,
    getPostsController,
    getPostController,
    searchPostController,
    uploadCommentController,
    deleteCommentController,
    getCommentsController,
    logOutController
}