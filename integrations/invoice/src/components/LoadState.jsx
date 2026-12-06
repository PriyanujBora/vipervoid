// The loading / error / empty states every list shares; renders children once data is there.
export default function LoadState({ loading, error, isEmpty, emptyText = 'Nothing here yet.', hasData = true, children }) {
  if (error) {
    return (
      <p className="error-box" role="alert">
        {error}
      </p>
    );
  }
  if (loading && !hasData) {
    return (
      <div className="loading" aria-label="Loading">
        <span />
        <span />
        <span />
      </div>
    );
  }
  if (isEmpty) return <div className="empty">{emptyText}</div>;
  return children;
}
