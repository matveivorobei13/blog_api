import "dotenv/config"
import express from "express"
import cors from "cors"
import cookieParser from 'cookie-parser'
import router from "./routs"

const app = express()


app.use(express.json())
app.use(cookieParser())
app.use(cors())

app.use("/api", router)
 
app.listen(process.env.PORT, () => console.log('Сервер пашет на 3000 порту'));