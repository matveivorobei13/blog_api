require('dotenv').config()
const express = require("express")
const cors = require("cors")
const cookieParser = require("cookie-parser")
const routs = require("./routs.js")

const app = express()


app.use(express.json())
app.use(cookieParser())
app.use(cors())

app.use("/api", routs)
 
app.listen(process.env.PORT, () => console.log('Сервер пашет на 3000 порту'));