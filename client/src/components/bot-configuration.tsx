import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

export default function BotConfiguration() {
  const { toast } = useToast();

  const { data: gymConfig, isLoading: gymLoading } = useQuery({
    queryKey: ["/api/bots/config/venoxgym"],
  });

  const { data: cpConfig, isLoading: cpLoading } = useQuery({
    queryKey: ["/api/bots/config/venoxcp"],
  });

  const { data: botStatus } = useQuery({
    queryKey: ["/api/bots/status"],
  });

  const saveBotConfigMutation = useMutation({
    mutationFn: (config: any) => apiRequest("POST", "/api/bots/config", config),
    onSuccess: () => {
      toast({
        title: "Configuration Saved",
        description: "Bot configuration has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bots/config"] });
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Failed to save configuration. Please try again.",
        variant: "destructive",
      });
    },
  });

  const restartBotsMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/bots/restart"),
    onSuccess: () => {
      toast({
        title: "Bots Restarted",
        description: "Both Discord bots have been restarted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bots/status"] });
    },
    onError: () => {
      toast({
        title: "Restart Failed",
        description: "Failed to restart the bots. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveConfig = () => {
    saveBotConfigMutation.mutate({});
  };

  const handleRestartBots = () => {
    restartBotsMutation.mutate();
  };

  return (
    <Card data-testid="bot-configuration">
      <CardHeader>
        <CardTitle>Bot Configuration</CardTitle>
        <p className="text-muted-foreground">Configure Discord bot settings and credentials</p>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* VENOXGYM Bot Config */}
          <div className="border border-border rounded-lg p-4" data-testid="venoxgym-config">
            <div className="flex items-center space-x-3 mb-4">
              <div className="fitness-gradient p-2 rounded-lg">
                <i className="fas fa-dumbbell text-white"></i>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">VENOXGYM BOT</h4>
                <p className="text-sm text-muted-foreground">Fitness & Challenge Management</p>
              </div>
              <div className="ml-auto">
                <div className={`w-2 h-2 ${(botStatus as any)?.venoxgym?.active ? 'bg-emerald-500' : 'bg-red-500'} rounded-full`}></div>
              </div>
            </div>
            
            {gymLoading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-muted rounded"></div>
                <div className="h-10 bg-muted rounded"></div>
                <div className="h-4 bg-muted rounded"></div>
                <div className="h-10 bg-muted rounded"></div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <Label className="block text-sm font-medium text-foreground mb-1">Bot Token</Label>
                  <div className="flex space-x-2">
                    <Input
                      type="password"
                      value={(gymConfig as any)?.token || ""}
                      className="flex-1"
                      disabled
                      data-testid="gym-token-display"
                    />
                    <Button variant="outline" size="sm">
                      <i className="fas fa-edit"></i>
                    </Button>
                  </div>
                </div>
                
                <div>
                  <Label className="block text-sm font-medium text-foreground mb-1">Client ID</Label>
                  <div className="flex space-x-2">
                    <Input
                      value={(gymConfig as any)?.clientId || ""}
                      className="flex-1"
                      disabled
                      data-testid="gym-client-id-display"
                    />
                    <Button variant="outline" size="sm">
                      <i className="fas fa-copy"></i>
                    </Button>
                  </div>
                </div>
                
                <div>
                  <Label className="block text-sm font-medium text-foreground mb-1">Avatar</Label>
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 fitness-gradient rounded-full flex items-center justify-center">
                      <i className="fas fa-dumbbell text-white text-lg"></i>
                    </div>
                    <Button variant="outline" size="sm" data-testid="change-gym-avatar">
                      Change Avatar
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* VENOXCP Bot Config */}
          <div className="border border-border rounded-lg p-4" data-testid="venoxcp-config">
            <div className="flex items-center space-x-3 mb-4">
              <div className="gaming-gradient p-2 rounded-lg">
                <i className="fas fa-gamepad text-white"></i>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">VENOXCP BOT</h4>
                <p className="text-sm text-muted-foreground">Gaming & Tournament Management</p>
              </div>
              <div className="ml-auto">
                <div className={`w-2 h-2 ${(botStatus as any)?.venoxcp?.active ? 'bg-amber-500' : 'bg-red-500'} rounded-full`}></div>
              </div>
            </div>
            
            {cpLoading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-muted rounded"></div>
                <div className="h-10 bg-muted rounded"></div>
                <div className="h-4 bg-muted rounded"></div>
                <div className="h-10 bg-muted rounded"></div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <Label className="block text-sm font-medium text-foreground mb-1">Bot Token</Label>
                  <div className="flex space-x-2">
                    <Input
                      type="password"
                      value={(cpConfig as any)?.token || ""}
                      className="flex-1"
                      disabled
                      data-testid="cp-token-display"
                    />
                    <Button variant="outline" size="sm">
                      <i className="fas fa-edit"></i>
                    </Button>
                  </div>
                </div>
                
                <div>
                  <Label className="block text-sm font-medium text-foreground mb-1">Client ID</Label>
                  <div className="flex space-x-2">
                    <Input
                      value={(cpConfig as any)?.clientId || ""}
                      className="flex-1"
                      disabled
                      data-testid="cp-client-id-display"
                    />
                    <Button variant="outline" size="sm">
                      <i className="fas fa-copy"></i>
                    </Button>
                  </div>
                </div>
                
                <div>
                  <Label className="block text-sm font-medium text-foreground mb-1">Avatar</Label>
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 gaming-gradient rounded-full flex items-center justify-center">
                      <i className="fas fa-gamepad text-white text-lg"></i>
                    </div>
                    <Button variant="outline" size="sm" data-testid="change-cp-avatar">
                      Change Avatar
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="mt-6 pt-6 border-t border-border">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-foreground">Bot Status</p>
              <p className="text-xs text-muted-foreground">
                Both bots are {(botStatus as any)?.venoxgym?.active && (botStatus as any)?.venoxcp?.active ? 'running and connected to Discord' : 'not fully operational'}
              </p>
            </div>
            <div className="flex space-x-3">
              <Button 
                variant="secondary"
                onClick={handleRestartBots}
                disabled={restartBotsMutation.isPending}
                data-testid="restart-bots-button"
              >
                {restartBotsMutation.isPending ? "Restarting..." : "Restart Bots"}
              </Button>
              <Button 
                onClick={handleSaveConfig}
                disabled={saveBotConfigMutation.isPending}
                data-testid="save-config-button"
              >
                {saveBotConfigMutation.isPending ? "Saving..." : "Save Configuration"}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
