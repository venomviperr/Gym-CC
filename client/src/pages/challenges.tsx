import { useQuery, useMutation } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import ChallengeCard from "@/components/challenge-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useState } from "react";

const GUILD_ID = "demo-guild-123";

export default function Challenges() {
  const [filter, setFilter] = useState("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    type: "",
    duration: "",
    description: ""
  });
  
  const { toast } = useToast();
  
  const { data: challenges, isLoading } = useQuery({
    queryKey: ["/api/challenges", GUILD_ID],
  });

  const createChallengeMutation = useMutation({
    mutationFn: (challengeData: any) => apiRequest("POST", `/api/challenges/${GUILD_ID}`, challengeData),
    onSuccess: () => {
      toast({
        title: "Challenge Created",
        description: "Challenge has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/challenges", GUILD_ID] });
      setIsCreateDialogOpen(false);
      setFormData({ title: "", type: "", duration: "", description: "" });
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Failed to create challenge. Please try again.",
        variant: "destructive",
      });
    },
  });

  const filteredChallenges = (challenges as any[])?.filter((challenge: any) => {
    if (filter === "all") return true;
    return challenge.status === filter;
  }) || [];

  const handleSubmit = () => {
    if (!formData.title || !formData.type || !formData.duration) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    createChallengeMutation.mutate({
      title: formData.title,
      type: formData.type,
      duration: parseInt(formData.duration),
      description: formData.description,
      challengerId: "demo-user-1", // Demo user ID
      challengedId: "demo-user-2", // Demo challenged user ID
    });
  };

  return (
    <>
      <Header 
        title="Challenge Management"
        description="Manage fitness challenges and member interactions"
        botType="venoxgym"
        actionButton={{
          label: "New Challenge",
          onClick: () => setIsCreateDialogOpen(true),
          icon: "fas fa-plus"
        }}
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Challenges</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <Label htmlFor="status-filter">Status</Label>
                <Select value={filter} onValueChange={setFilter}>
                  <SelectTrigger data-testid="status-filter">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Challenges</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <Label htmlFor="search-challenges">Search</Label>
                <Input 
                  id="search-challenges"
                  placeholder="Search challenges..."
                  data-testid="search-input"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Challenges List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Challenges ({filteredChallenges.length})</CardTitle>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" data-testid="export-challenges">
                  <i className="fas fa-download mr-2"></i>
                  Export
                </Button>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredChallenges.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-challenges">
                <i className="fas fa-dumbbell text-4xl mb-4 opacity-50"></i>
                <p>No challenges found</p>
                {filter !== "all" && (
                  <p className="text-sm">Try changing the filter or create a new challenge</p>
                )}
              </div>
            ) : (
              filteredChallenges.map((challenge: any) => (
                <ChallengeCard 
                  key={challenge.id} 
                  challenge={challenge}
                  guildId={GUILD_ID}
                  showActions={true}
                  data-testid={`challenge-${challenge.id}`}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Challenge Creation Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Challenge</DialogTitle>
            <DialogDescription>
              Create a new fitness challenge for members to participate in.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="challenge-title">Challenge Title *</Label>
              <Input
                id="challenge-title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., 30-Day Push-up Challenge"
                data-testid="challenge-title"
              />
            </div>
            
            <div>
              <Label htmlFor="challenge-type">Challenge Type *</Label>
              <Select value={formData.type} onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}>
                <SelectTrigger data-testid="challenge-type">
                  <SelectValue placeholder="Select challenge type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weight-loss">Weight Loss</SelectItem>
                  <SelectItem value="push-ups">Push-ups</SelectItem>
                  <SelectItem value="running">Running</SelectItem>
                  <SelectItem value="gym-streak">Gym Streak</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="challenge-duration">Duration (days) *</Label>
              <Input
                id="challenge-duration"
                type="number"
                value={formData.duration}
                onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                placeholder="e.g., 7, 14, 30"
                min="1"
                data-testid="challenge-duration"
              />
            </div>
            
            <div>
              <Label htmlFor="challenge-description">Description</Label>
              <Textarea
                id="challenge-description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the challenge goals and requirements..."
                rows={3}
                data-testid="challenge-description"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={createChallengeMutation.isPending}
              data-testid="submit-challenge"
            >
              {createChallengeMutation.isPending ? "Creating..." : "Create Challenge"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
