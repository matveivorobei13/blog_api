
import { Pool } from "pg"
import crypto from "crypto"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import * as Types from "./types"



const pool = new Pool ({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT as number | undefined
})


async function registerService(user: Types.Register, path: string): Promise<Types.RegisterFunction> {
    const validate = await pool.query<Types.Author>(`SELECT *
        FROM authors WHERE
        name = $1 OR email = $2`, [user.name, user.email])
    
    if(validate.rows.length !== 0) {
        const foundUser = validate.rows[0]
        if(foundUser.name === user.name) throw new Error('NAME_ALREADY_EXISTS')
        if(foundUser.email === user.email) throw new Error('EMAIL_ALREADY_EXISTS')
    }
    const hash = await bcrypt.hash(user.password, 10)
    const newUser = await pool.query<Types.Author>(`INSERT INTO authors(name, email, password, avatar)
        VALUES ($1, $2, $3, $4) RETURNING *`, [user.name, user.email, hash, path])
        
        const access = jwt.sign({id: newUser.rows[0].id},
            process.env.JWT_SECRET as string,
            {expiresIn: '15m'}
        )
        const refresh = crypto.randomBytes(40).toString("hex")

     const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    
    await pool.query(
        `INSERT INTO tokens(author_id, token, expires_at) VALUES ($1, $2, $3)`,
        [newUser.rows[0].id, refresh, expiresAt]
    );

    
    const { password, ...userWithoutPassword } = newUser.rows[0];

    return { user: userWithoutPassword, access, refresh };

}

async function loginService(user: Types.Login): Promise<Types.RegisterFunction>{
    const findedUsers = await pool.query<Types.Author>(`SELECT * FROM authors WHERE
        name = $1`, [user.name])
    if(findedUsers.rows.length === 0) throw new Error("INCORECT_DATA")
    
    const result = await bcrypt.compare(user.password, findedUsers.rows[0].password)
    if(!result) throw new Error("INCORECT_DATA")
    const access = jwt.sign({
        id: findedUsers.rows[0].id},
        process.env.JWT_SECRET as string,
        {expiresIn: "15m"})
    const refresh = crypto.randomBytes(40).toString('hex')
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await pool.query(
        `INSERT INTO tokens(author_id, token, expires_at) VALUES ($1, $2, $3)`,
        [findedUsers.rows[0].id, refresh, expiresAt]
    );
    
    const { password, ...userWithoutPassword } = findedUsers.rows[0];
    

    return {user: userWithoutPassword, access, refresh}

}

async function meService(id: number | string): Promise<Omit<Types.Author, "password">>{
    const user = await pool.query<Types.Author>(`SELECT *
        FROM authors WHERE id = $1`, [id])
    const { password, ...userWithoutPassword } = user.rows[0];
    return userWithoutPassword
}

async function refreshService(oldRefreshToken: string): Promise<Types.RefreshFunction>{
    const token = await pool.query<Types.RefreshToken>(`SELECT * FROM tokens WHERE
        token = $1`, [oldRefreshToken])
        if(token.rows.length === 0){
            throw new Error("TOKEN_NOT_FOUND")
        }
    const refreshToken = token.rows[0]
    if(new Date(refreshToken.expires_at) < new Date()){
        await pool.query(`DELETE FROM tokens WHERE id = $1`, [refreshToken.id])
        throw new Error("TOKEN_EXPIRED")
    }
    await pool.query(`DELETE FROM tokens WHERE id = $1`, [refreshToken.id])

     const access: string = jwt.sign({
        id: refreshToken.author_id},
        "secretKey",
        {expiresIn: "15m"})
    const refresh: string = crypto.randomBytes(40).toString('hex')
    const expiresAt: Date = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await pool.query(
        `INSERT INTO tokens(author_id, token, expires_at) VALUES ($1, $2, $3)`,
        [refreshToken.author_id, refresh, expiresAt]
    );
    

    return {access, refresh}

}

async function uploadPostService(post: Types.Post, author_id: string | number): Promise<Types.PostDate>{
    const newPost = await pool.query<Types.PostDate>(`INSERT INTO posts (author_id, title, content)
        VALUES ($1, $2, $3) RETURNING *`, [author_id, post.title, post.content])
    return newPost.rows[0]
}

async function updatePostService(post_id: string | number, author_id: string | number, newPost: Types.Post): Promise<Types.PostDate>{
    const posts = await pool.query<Types.PostDate>(`SELECT * FROM posts WHERE id = $1`, [post_id])
    if(posts.rows.length === 0) throw new Error("POST_NOT_FOUND")
    if(posts.rows[0].author_id !== author_id) throw new Error("FORBIDDEN")
    
    const updatedPost = await pool.query<Types.PostDate>(`UPDATE posts
        SET title = $1,
        content = $2  
        WHERE id = $3 RETURNING *`, [newPost.title, newPost.content, post_id])
    
    return updatedPost.rows[0]
}

async function deletePostService(post_id: string | number, author_id: string | number): Promise<void> {
    const posts = await pool.query<Types.PostDate>(`SELECT * FROM posts WHERE id = $1`,
        [post_id]
    
    )
    if(posts.rows.length === 0) throw new Error("POST_NOT_FOUND")
    if (posts.rows[0].author_id !== author_id) throw new Error("FORBIDDEN")
    
    await pool.query(`DELETE FROM posts WHERE id = $1`, [post_id])
    
}


async function getPostsService(page: number): Promise<Types.UserPost[]>{
    const currentPage = (!page || page < 1) ? 1 : page;
    const startPostPoint = currentPage * 20 - 20
    const posts = await pool.query<Types.UserPost>(`SELECT a.avatar, a.name, p.title, p.content, p.id FROM posts p
        JOIN authors a ON a.id = p.author_id LIMIT 20 OFFSET $1`, [startPostPoint])

    return posts.rows
}

async function getPostService(id: string | number): Promise<Types.UserPost> {
    const post = await pool.query<Types.UserPost>(`SELECT a.avatar, a.name, p.title, p.content, p.id FROM posts p
        JOIN authors a ON a.id = p.author_id WHERE p.id = $1`, [id])
    return post.rows[0]
}

async function searchPostService(search: string): Promise<Types.UserPost[]> {
    const posts = await pool.query(`SELECT a.avatar, a.name, p.title, p.content, p.id FROM posts p
        JOIN authors a ON a.id = p.author_id WHERE p.title ILIKE $1`, [`%${search}%`])

    return posts.rows
}

async function uploadCommentService(author_id: string | number, post_id: string | number, text: string): Promise<Types.Comment> {
    const post = await pool.query<Types.PostDate>(`SELECT * FROM posts WHERE id = $1`, [post_id])
    if(post.rows.length === 0) throw new Error("POST_NOT_FOUND") 
    const comment = await pool.query<Types.Comment>(`INSERT INTO comments (author_id, post_id, text)
        VALUES ($1, $2, $3) RETURNING *`, [author_id, post_id, text])

    return comment.rows[0]
}

async function deleteCommentService(author_id: string | number, comment_id: string | number): Promise<void>{
    const comment = await pool.query<Types.Comment>(`SELECT * FROM comments WHERE id = $1`, [comment_id])
    if(comment.rows.length === 0) throw new Error("COMMENT_NOT_FOUND")
    
    const author = await pool.query<Types.Author>(`SELECT * FROM authors WHERE id = $1`, [comment.rows[0].author_id])
    if(author.rows[0].id !== author_id) throw new Error("FORBIDDEN")

    await pool.query(`DELETE FROM comments WHERE id = $1`, [comment_id])
    
}

async function getCommentsService(post_id: string | number): Promise<Types.WatchComments[]>{
    const comments = await pool.query<Types.WatchComments>(`SELECT c.text, c.author_id, c.id, a.name, a.avatar, c.created_at FROM comments c
        JOIN authors a ON c.author_id = a.id WHERE c.post_id = $1 ORDER BY created_at DESC`, [post_id])

    return comments.rows
}

async function logOutService(token: string): Promise<void>{
    const isToken = await pool.query<Types.RefreshToken>(`SELECT * FROM tokens WHERE token = $1`, [token])
    if(isToken.rows.length === 0) throw new Error("TOKEN_NOT_FOUND")
    await pool.query(`DELETE FROM tokens WHERE token = $1`, [token])
    
}
export {
    registerService,
    loginService,
    meService,
    refreshService,
    uploadPostService,
    updatePostService,
    deletePostService,
    getPostsService,
    getPostService,
    searchPostService,
    uploadCommentService,
    deleteCommentService,
    getCommentsService,
    logOutService
}


