ARG NODE_IMAGE=public.ecr.aws/docker/library/node:22-bookworm-slim
FROM ${NODE_IMAGE}
WORKDIR /studio/项目
COPY ui/ ./ui/
COPY server/ ./server/
USER node
CMD ["node","server/serve.mjs"]
