import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const GUILD_ID = "demo-guild-123";

// Form validation schema
const createMatchSchema = z.object({
  type: z.string().min(1, "Match type is required"),
  players: z.string().min(1, "Players list is required")
    .refine((val) => {
      const playersArray = val.split(",").map(p => p.trim()).filter(p => p.length > 0);
      return playersArray.length > 0;
    }, "At least one valid player is required"),
  scheduledAt: z.string().min(1, "Scheduled date and time is required")
    .refine((val) => {
      const date = new Date(val);
      return date > new Date();
    }, "Scheduled date must be in the future"),
  points: z.number().min(1, "Points must be at least 1").max(10, "Points cannot exceed 10").default(1),
});

type CreateMatchForm = z.infer<typeof createMatchSchema>;

export default function MatchOrganizer() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const { data: matches, isLoading, refetch } = useQuery({
    queryKey: ["/api/matches", GUILD_ID],
  });

  const form = useForm<CreateMatchForm>({
    resolver: zodResolver(createMatchSchema),
    defaultValues: {
      type: "1v1",
      players: "",
      scheduledAt: "",
      points: 1,
    },
  });

  const createMatchMutation = useMutation({
    mutationFn: async (data: CreateMatchForm) => {
      const playersArray = data.players
        .split(",")
        .map(p => p.trim())
        .filter(p => p.length > 0);
        
      const matchData = {
        type: data.type,
        game: "call-of-duty",
        players: playersArray,
        scheduledAt: new Date(data.scheduledAt).toISOString(),
        points: data.points,
        status: "scheduled",
      };
      
      return apiRequest("POST", `/api/matches/${GUILD_ID}`, matchData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Match created successfully!",
      });
      setIsDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/matches", GUILD_ID] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create match",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateMatchForm) => {
    createMatchMutation.mutate(data);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled": return "bg-blue-500";
      case "in-progress": return "bg-yellow-500";
      case "completed": return "bg-green-500";
      case "cancelled": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <>
      <Header 
        title="Match Organizer"
        description="Create and manage Call of Duty matches"
        botType="venoxcp"
        actionButton={{
          label: "Create Match",
          onClick: () => setIsDialogOpen(true),
          icon: "fas fa-plus"
        }}
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        {/* Match Types */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="cursor-pointer hover:border-primary transition-colors" data-testid="match-type-1v1">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="gaming-gradient p-3 rounded-lg inline-flex mb-3">
                  <i className="fas fa-user text-white text-xl"></i>
                </div>
                <h3 className="font-semibold">1v1 Match</h3>
                <p className="text-sm text-muted-foreground">Individual competition</p>
              </div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary transition-colors" data-testid="match-type-2v2">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="gaming-gradient p-3 rounded-lg inline-flex mb-3">
                  <i className="fas fa-users text-white text-xl"></i>
                </div>
                <h3 className="font-semibold">2v2 Match</h3>
                <p className="text-sm text-muted-foreground">Team vs team</p>
              </div>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:border-primary transition-colors" data-testid="match-type-4v4">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="gaming-gradient p-3 rounded-lg inline-flex mb-3">
                  <i className="fas fa-layer-group text-white text-xl"></i>
                </div>
                <h3 className="font-semibold">4v4 Match</h3>
                <p className="text-sm text-muted-foreground">Squad battle</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Matches */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Active Matches</CardTitle>
              <Button variant="outline" size="sm" data-testid="refresh-matches">
                <i className="fas fa-refresh mr-2"></i>
                Refresh
              </Button>
            </div>
          </CardHeader>
          
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : !(matches as any[]) || (matches as any[]).length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-matches">
                <i className="fas fa-gamepad text-4xl mb-4 opacity-50"></i>
                <p>No matches found</p>
                <p className="text-sm">Create a match to get started</p>
              </div>
            ) : (
              <div className="space-y-4">
                {(matches as any[]).map((match: any) => (
                  <div key={match.id} className="border border-border rounded-lg p-4 hover:border-primary/50 transition-colors" data-testid={`match-${match.id}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <div className="gaming-gradient p-2 rounded-lg">
                            <i className="fas fa-gamepad text-white"></i>
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{match.type} Call of Duty Match</p>
                            <p className="text-sm text-muted-foreground">
                              Players: {match.players?.length || 0}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <span><i className="fas fa-calendar mr-1"></i>{new Date(match.scheduledAt).toLocaleDateString()}</span>
                          <span><i className="fas fa-clock mr-1"></i>{new Date(match.scheduledAt).toLocaleTimeString()}</span>
                          <Badge className={getStatusColor(match.status)}>
                            {match.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button variant="outline" size="sm">
                          <i className="fas fa-eye"></i>
                        </Button>
                        <Button variant="outline" size="sm">
                          <i className="fas fa-ellipsis-v"></i>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create Match Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[500px]" data-testid="dialog-create-match">
            <DialogHeader>
              <DialogTitle data-testid="dialog-title-create-match">Create New Match</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-create-match">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Match Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-match-type">
                            <SelectValue placeholder="Select match type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1v1" data-testid="option-1v1">1v1 Match</SelectItem>
                          <SelectItem value="2v2" data-testid="option-2v2">2v2 Match</SelectItem>
                          <SelectItem value="4v4" data-testid="option-4v4">4v4 Match</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="players"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Players</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Enter player usernames separated by commas (e.g., player1, player2, player3)"
                          className="resize-none"
                          rows={3}
                          data-testid="textarea-players"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="scheduledAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Scheduled Date & Time</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="datetime-local"
                          min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                          data-testid="input-scheduled-time"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="points"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Points Value</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="1"
                          max="10"
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          data-testid="input-points"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsDialogOpen(false);
                      form.reset();
                    }}
                    data-testid="button-cancel-match"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMatchMutation.isPending}
                    data-testid="button-submit-match"
                  >
                    {createMatchMutation.isPending ? "Creating..." : "Create Match"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
