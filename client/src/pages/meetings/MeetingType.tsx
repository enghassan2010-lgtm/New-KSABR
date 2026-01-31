export default function MeetingType({ meetingType }: { meetingType: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{meetingType} Meetings</h1>
      <p className="text-muted-foreground">Meeting management coming soon...</p>
    </div>
  );
}
