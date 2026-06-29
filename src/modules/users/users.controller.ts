import { Request, Response } from 'express';
import { UsersService } from './users.service';

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const users = await this.usersService.list(req.user!.organizationId);
    res.status(200).json(users);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const user = await this.usersService.getById(String(req.params.id), req.user!.organizationId);
    res.status(200).json(user);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const user = await this.usersService.create(req.user!.organizationId, req.body);
    res.status(201).json(user);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const user = await this.usersService.update(String(req.params.id), req.user!.organizationId, req.body);
    res.status(200).json(user);
  };

  deactivate = async (req: Request, res: Response): Promise<void> => {
    const user = await this.usersService.deactivate(String(req.params.id), req.user!.organizationId);
    res.status(200).json(user);
  };
}
