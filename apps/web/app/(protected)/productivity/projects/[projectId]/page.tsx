import { ProjectDetailView } from '@/components/productivity/tasks/project-detail-view'

export default async function ProjectPage({
  params
}: {
  params: Promise<{ projectId: string }>
}) {
  const { projectId } = await params
  return <ProjectDetailView projectId={projectId} />
}
