import type { Request, Response } from "express"

export const getAllUsers = async(req: Request, res: Response) => {
    res.send({data: [11, 12, 13]})
}