import { ParamsDictionary } from "express-serve-static-core"
import * as schemas from "./schemas"
import { z } from "zod"
export interface User {
    id: string | number,
    
}

export interface Params extends ParamsDictionary {
  id: string;
}

export type Register = z.infer<typeof schemas.register>
export type Login = z.infer<typeof schemas.login>
export type Post = z.infer<typeof schemas.post>


export type RefreshFunction = {
  access: string,
  refresh: string
}

export type RegisterFunction = RefreshFunction & {
  user: Omit<Author, "password">
}

export interface Author {
  id: string | number,
  name: string,
  email: string,
  avatar: string,
  password: string
}

export interface Comment {
    id: string | number,
    author_id: string | number,
    post_id: string | number,
    text: string,
    created_at: Date
}

export interface PostDate {
    id: string | number,
    author_id: string | number,
    title: string,
    content: string
}

export interface RefreshToken {
    id: string | number,
    author_id: string | number,
    token: string,
    created_at: Date,
    expires_at: Date
}

export interface UserPost {
  avatar: string,
  name: string,
  title: string,
  content: string,
  id: string | number
}

export type WatchComments = Omit<Comment, "post_id"> & {
  avatar: string,
  name: string
}