import { Request, Response } from 'express';
import { TasksService } from './tasks.service';
import { ListTasksQuery } from './tasks.schema';

export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const task = await this.tasksService.create(req.user!, req.body);
    res.status(201).json(task);
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const result = await this.tasksService.list(req.user!, req.query as unknown as ListTasksQuery);
    res.status(200).json(result);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const task = await this.tasksService.getById(String(req.params.id), req.user!.organizationId);
    res.status(200).json(task);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const task = await this.tasksService.update(req.user!, String(req.params.id), req.body);
    res.status(200).json(task);
  };

  updateStatus = async (req: Request, res: Response): Promise<void> => {
    const task = await this.tasksService.updateStatus(req.user!, String(req.params.id), req.body.status);
    res.status(200).json(task);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const result = await this.tasksService.delete(req.user!, String(req.params.id));
    res.status(204).json(result);
  };
}
