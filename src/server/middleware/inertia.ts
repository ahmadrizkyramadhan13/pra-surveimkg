import { Request, Response, NextFunction } from 'express';

export interface InertiaPageObject<TProps = Record<string, unknown>> {
  component: string;
  props: TProps;
  url: string;
  version: string;
}

declare global {
  namespace Express {
    interface Response {
      inertia: <TProps extends Record<string, unknown> = Record<string, unknown>>(
        component: string,
        props?: TProps
      ) => Response;
    }
  }
}

export function inertiaMiddleware(version = '2.0.0') {
  return (req: Request, res: Response, next: NextFunction) => {
    res.inertia = <TProps extends Record<string, unknown> = Record<string, unknown>>(
      component: string,
      props: TProps = {} as TProps
    ) => {
      const page: InertiaPageObject<TProps> = {
        component,
        props,
        url: req.originalUrl || req.url,
        version,
      };

      if (req.header('X-Inertia')) {
        res.setHeader('X-Inertia', 'true');
        res.setHeader('Vary', 'X-Inertia');
        return res.status(200).json(page);
      }

      const escapedPage = JSON.stringify(page).replace(/'/g, '&#39;');
      return res.status(200).send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BMKG Pre-Survey Telemetry System v2.0</title>
</head>
<body>
  <div id="app" data-page='${escapedPage}'></div>
  <script type="module" src="/src/client/main.tsx"></script>
</body>
</html>`);
    };

    next();
  };
}
