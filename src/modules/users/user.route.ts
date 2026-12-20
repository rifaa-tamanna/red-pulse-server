import { Router } from "express"

export const userRouter = Router() 

userRouter.get('/', (req, res) => {
    res.send({data: [1, 2, 3]})
})