import { Project, Task } from '@prisma/client';
import { AuthUser, RefreshTokenPayload } from '../common/types/auth';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      refreshTokenPayload?: RefreshTokenPayload;
      resources?: {
        task?: Task;
        project?: Project;
      };
    }
  }
}

export {};
