import * as services from "./services.js"
import { z } from 'zod'
import { Request, Response } from "express";
import { Params } from "./types"
import * as Types from "./types"
async function registerController(req: Request<{}, any, Types.Register>, res: Response){
    try{
        const imgPath = req.file!.filename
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
        if(e instanceof Error){
            if (e.message === 'EMAIL_ALREADY_EXISTS') return res.status(409).json({ message: 'Email занят' });
            if (e.message === 'NAME_ALREADY_EXISTS') return res.status(409).json({ message: 'Имя занято' });
            
        }
        
        return res.status(500).json({ message: 'Ошибка сервера' });
    }
    
    
}

async function loginController(req: Request<{}, any, Types.Login>, res: Response){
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
        if(e instanceof Error){
            if(e.message === "INCORECT_DATA") return res.json({status: "error", message: "неправильное имя или пароль"})
        }
        
        
        return res.status(500).json({ message: 'Ошибка сервера' });
    }
}

async function meController(req: Request, res: Response){
    try{
        const userId = req.user!.id
        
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

async function refreshController(req: Request, res: Response){
    const refreshToken = req.cookies.refresh as string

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
        if(e instanceof Error){
            if (e.message === "TOKEN_NOT_FOUND" || e.message === "TOKEN_EXPIRED") {
            // Если токен взломан или протух — заставляем юзера логиниться заново
            return res.status(401).json({ status: "error", message: "Сессия истекла. Войдите заново" });
        }
         
        }
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    
    }   
}


async function uploadPostController(req: Request<{}, any, Types.Post>, res: Response) {
    try{
         const post = req.body
        const id = req.user!.id

        const newPost = await services.uploadPostService(post, id)
        return res.json({status:"ok", message:"пост опубликован", post: newPost})
    }
    catch(e){
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
   

    
}

async function updatePostController(req: Request<Params, any, Types.Post>, res: Response) {
    try{
        const author_id = req.user!.id
        const post_id = parseInt(req.params.id, 10)
        if(isNaN(post_id) || post_id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });

        const updatedPost = await services.updatePostService(post_id, author_id, req.body)

        return res.json({status: "ok", message: "пост обновлен", post: updatedPost})
    }
    catch(e){
        if(e instanceof Error){
            if (e.message === "POST_NOT_FOUND") return res.status(404).json({ status: "error", message: "Пост не найден" });
            if (e.message === "FORBIDDEN") return res.status(403).json({ status: "error", message: "Вы не можете редактировать чужой пост" });
        }
        
        
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
   
}

async function deletePostController(req: Request<Params>, res: Response) {
    try{
        const post_id = parseInt(req.params.id, 10)
        const author_id = req.user!.id
        if(isNaN(post_id) || post_id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });

        await services.deletePostService(post_id, author_id)
        return res.json({status: "ok", message: "пост удален"})
    }
    catch(e){
        if(e instanceof Error){
            if (e.message === "POST_NOT_FOUND") return res.status(404).json({ status: "error", message: "Пост не найден" });
            if (e.message === "FORBIDDEN") return res.status(403).json({ status: "error", message: "Вы не можете удалить чужой пост" });
        }
        
       
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }

}

async function getPostsController(req: Request, res: Response) {
    try{
        const page = parseInt(req.query.page as string, 10) || 1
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

async function getPostController(req: Request<Params>, res: Response) {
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

async function searchPostController(req: Request, res: Response) {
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

async function uploadCommentController(req: Request<Params>, res: Response) {
    try{
        const author_id = req.user!.id
        const post_id = parseInt(req.params.id, 10)
        if(isNaN(post_id) || post_id <= 0)  return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });

        const text = req.body.text as string 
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
        if(e instanceof Error){
            if(e.message === "POST_NOT_FOUND") return res.status(404).json({ status: "error", message: "Пост не найден" });
        }
        
        
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
    
}

async function deleteCommentController(req: Request<Params>, res: Response){
    try{
        
        const commentId = parseInt(req.params.id, 10)
        console.log(commentId)
        if(isNaN(commentId) || commentId <= 0) return res.status(400).json({ 
                                                    status: "error", 
                                                    message: "Неверный формат ID. Ожидалось положительное число." 
                                                });
        await services.deleteCommentService(req.user!.id, commentId)
        return res.json({status: "ok", message: "коментарий удален"})
    }
    catch(e){
        if(e instanceof Error){
            if(e.message === "COMMENT_NOT_FOUND") return res.status(404).json({status: "error", message: "коментарий не найден"})
            if(e.message === "FORBIDDEN") return res.status(403).json({status: "error", message: "вы не можете удалить чужой коментарий"})
        }
        
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
    
}

async function getCommentsController(req: Request<Params>, res: Response){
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

async function logOutController(req: Request, res: Response) {
    try{
        const token = req.cookies.refresh as string
        if(!token) return res.status(401).json({status: "error", message: "токена нет"})
        await services.logOutService(token)
        res.clearCookie("refresh", {
            httpOnly: true
        })
        return res.json({status: "ok", message: "вы выйшли из аккаунта"})
    }
    catch(e){
        if(e instanceof Error){
            if(e.message === "TOKEN_NOT_FOUND") return res.status(401).json({status: "error", message: "токен не найден"})
        }
        
        
        return res.status(500).json({ status: "error", message: "Ошибка сервера" });
    }
}
export {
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