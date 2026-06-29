import { Request, Response } from 'express';
import { ProjectsService } from './projects.service';

export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const projects = await this.projectsService.list(req.user!.organizationId);
    res.status(200).json(projects);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const project = await this.projectsService.getById(String(req.params.id), req.user!.organizationId);
    res.status(200).json(project);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const project = await this.projectsService.create(req.user!.organizationId, req.user!.userId, req.body);
    res.status(201).json(project);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const project = await this.projectsService.update(String(req.params.id), req.user!.organizationId, req.body);
    res.status(200).json(project);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const result = await this.projectsService.delete(String(req.params.id), req.user!.organizationId);
    res.status(200).json(result);
  };
}
