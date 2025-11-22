type ProfilingDataForRootBackend = any;
type MeasureSummary = any;
type CommitData = any;
type UpdaterData = any;

export const getSummary = (
  profilingData: ProfilingDataForRootBackend
): MeasureSummary => {
  return {
    totalDuration: profilingData.commitData.reduce(
      (sum: number, commit: CommitData) => sum + commit.duration,
      0
    ),
    commitCount: profilingData.commitData.length,
    componentUpdateCount: profilingData.commitData.reduce(
      (sum: number, commit: CommitData) => {
        const changeDescriptions = commit.changeDescriptions ?? [];
        return sum + changeDescriptions.length;
      },
      0
    ),
  };
};

export const getCommits = (
  profilingData: ProfilingDataForRootBackend
): CommitData[] => {
  return profilingData.commitData.map((commit: CommitData) => {
    const changes = (commit.changeDescriptions ?? []).map(
      ([_, change]: [any, any]) => ({
        isFirstMount: change.isFirstMount,
        didHooksChange: change.didHooksChange,
        props: change.props,
        state: change.state,
        hooks: change.hooks ?? null,
        context: !!change.context,
      })
    );

    const updaters =
      commit.updaters?.map((updater: UpdaterData) => ({
        componentName: updater.displayName ?? "Unknown",
      })) ?? [];

    return {
      changes,
      timestamp: commit.timestamp,
      duration: commit.duration,
      relativeTimestamp:
        commit.timestamp - profilingData.commitData[0].timestamp,
      updaters,
    };
  });
};
