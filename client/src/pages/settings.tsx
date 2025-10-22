import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

export default function Settings() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("bot-config");
  
  // Form state for bot configurations
  const [gymFormData, setGymFormData] = useState({
    token: "",
    clientId: "",
    isActive: true
  });
  
  const [cpFormData, setCpFormData] = useState({
    token: "",
    clientId: "",
    isActive: true
  });

  const { data: botStatus, isLoading: statusLoading } = useQuery({
    queryKey: ["/api/bots/status"],
  });

  const { data: gymConfig, isLoading: gymLoading } = useQuery({
    queryKey: ["/api/bots/config/venoxgym"],
  });

  const { data: cpConfig, isLoading: cpLoading } = useQuery({
    queryKey: ["/api/bots/config/venoxcp"],
  });

  // Initialize form data when configs are loaded
  useEffect(() => {
    if (gymConfig) {
      setGymFormData({
        token: (gymConfig as any)?.token || "",
        clientId: (gymConfig as any)?.clientId || "",
        isActive: (gymConfig as any)?.isActive ?? true
      });
    }
  }, [gymConfig]);

  useEffect(() => {
    if (cpConfig) {
      setCpFormData({
        token: (cpConfig as any)?.token || "",
        clientId: (cpConfig as any)?.clientId || "",
        isActive: (cpConfig as any)?.isActive ?? true
      });
    }
  }, [cpConfig]);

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

  const saveBotConfigMutation = useMutation({
    mutationFn: (config: any) => apiRequest("POST", "/api/bots/config", config),
    onSuccess: () => {
      toast({
        title: "Configuration Saved",
        description: "Bot configuration has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bots/config/venoxgym"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bots/config/venoxcp"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bots/status"] });
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Failed to save configuration. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleRestartBots = () => {
    restartBotsMutation.mutate();
  };

  const handleSaveConfig = (botType: string) => {
    const formData = botType === "venoxgym" ? gymFormData : cpFormData;
    saveBotConfigMutation.mutate({ ...formData, botType });
  };

  return (
    <>
      <Header 
        title="Settings"
        description="Configure Discord bot settings and manage system preferences"
        botType="venoxgym"
        actionButton={{
          label: "Restart Bots",
          onClick: handleRestartBots,
          icon: "fas fa-refresh",
          loading: restartBotsMutation.isPending
        }}
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        {/* Settings Navigation */}
        <Card>
          <CardContent className="p-0">
            <div className="flex border-b">
              <button
                onClick={() => setActiveTab("bot-config")}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "bot-config"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
                data-testid="tab-bot-config"
              >
                Bot Configuration
              </button>
              <button
                onClick={() => setActiveTab("system")}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "system"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
                data-testid="tab-system"
              >
                System Settings
              </button>
              <button
                onClick={() => setActiveTab("advanced")}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "advanced"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
                data-testid="tab-advanced"
              >
                Advanced
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Bot Configuration Tab */}
        {activeTab === "bot-config" && (
          <div className="space-y-6">
            {/* Bot Status Overview */}
            <Card>
              <CardHeader>
                <CardTitle>Bot Status</CardTitle>
              </CardHeader>
              <CardContent>
                {statusLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-3" data-testid="venoxgym-status">
                      <div className="fitness-gradient p-2 rounded-lg">
                        <i className="fas fa-dumbbell text-white"></i>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">VENOXGYM Bot</p>
                        <p className="text-sm text-muted-foreground">Fitness & Challenge Management</p>
                      </div>
                      <Badge className={(botStatus as any)?.venoxgym?.active ? "bg-green-500" : "bg-red-500"}>
                        {(botStatus as any)?.venoxgym?.active ? "Online" : "Offline"}
                      </Badge>
                    </div>

                    <div className="flex items-center space-x-3" data-testid="venoxcp-status">
                      <div className="gaming-gradient p-2 rounded-lg">
                        <i className="fas fa-gamepad text-white"></i>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">VENOXCP Bot</p>
                        <p className="text-sm text-muted-foreground">Gaming & Tournament Management</p>
                      </div>
                      <Badge className={(botStatus as any)?.venoxcp?.active ? "bg-green-500" : "bg-red-500"}>
                        {(botStatus as any)?.venoxcp?.active ? "Online" : "Offline"}
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Bot Configurations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* VENOXGYM Configuration */}
              <Card>
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="fitness-gradient p-2 rounded-lg">
                      <i className="fas fa-dumbbell text-white"></i>
                    </div>
                    <div>
                      <CardTitle>VENOXGYM Bot</CardTitle>
                      <p className="text-sm text-muted-foreground">Fitness & Challenge Management</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {gymLoading ? (
                    <div className="animate-pulse space-y-3">
                      <div className="h-4 bg-muted rounded"></div>
                      <div className="h-10 bg-muted rounded"></div>
                      <div className="h-4 bg-muted rounded"></div>
                      <div className="h-10 bg-muted rounded"></div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <Label htmlFor="gym-token">Bot Token</Label>
                        <div className="flex space-x-2">
                          <Input
                            id="gym-token"
                            type="password"
                            value={gymFormData.token}
                            onChange={(e) => setGymFormData(prev => ({ ...prev, token: e.target.value }))}
                            placeholder="Enter bot token..."
                            data-testid="gym-token-input"
                          />
                          <Button variant="outline" size="sm">
                            <i className="fas fa-edit"></i>
                          </Button>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="gym-client-id">Client ID</Label>
                        <div className="flex space-x-2">
                          <Input
                            id="gym-client-id"
                            value={gymFormData.clientId}
                            onChange={(e) => setGymFormData(prev => ({ ...prev, clientId: e.target.value }))}
                            placeholder="Enter client ID..."
                            data-testid="gym-client-id-input"
                          />
                          <Button variant="outline" size="sm">
                            <i className="fas fa-copy"></i>
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Bot Active</Label>
                          <p className="text-sm text-muted-foreground">Enable/disable this bot</p>
                        </div>
                        <Switch
                          checked={gymFormData.isActive}
                          onCheckedChange={(checked) => setGymFormData(prev => ({ ...prev, isActive: checked }))}
                          data-testid="gym-active-switch"
                        />
                      </div>

                      <Button 
                        className="w-full"
                        onClick={() => handleSaveConfig("venoxgym", gymConfig)}
                        disabled={saveBotConfigMutation.isPending}
                        data-testid="save-gym-config"
                      >
                        {saveBotConfigMutation.isPending ? "Saving..." : "Save Configuration"}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* VENOXCP Configuration */}
              <Card>
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="gaming-gradient p-2 rounded-lg">
                      <i className="fas fa-gamepad text-white"></i>
                    </div>
                    <div>
                      <CardTitle>VENOXCP Bot</CardTitle>
                      <p className="text-sm text-muted-foreground">Gaming & Tournament Management</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cpLoading ? (
                    <div className="animate-pulse space-y-3">
                      <div className="h-4 bg-muted rounded"></div>
                      <div className="h-10 bg-muted rounded"></div>
                      <div className="h-4 bg-muted rounded"></div>
                      <div className="h-10 bg-muted rounded"></div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <Label htmlFor="cp-token">Bot Token</Label>
                        <div className="flex space-x-2">
                          <Input
                            id="cp-token"
                            type="password"
                            value={cpFormData.token}
                            onChange={(e) => setCpFormData(prev => ({ ...prev, token: e.target.value }))}
                            placeholder="Enter bot token..."
                            data-testid="cp-token-input"
                          />
                          <Button variant="outline" size="sm">
                            <i className="fas fa-edit"></i>
                          </Button>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="cp-client-id">Client ID</Label>
                        <div className="flex space-x-2">
                          <Input
                            id="cp-client-id"
                            value={cpFormData.clientId}
                            onChange={(e) => setCpFormData(prev => ({ ...prev, clientId: e.target.value }))}
                            placeholder="Enter client ID..."
                            data-testid="cp-client-id-input"
                          />
                          <Button variant="outline" size="sm">
                            <i className="fas fa-copy"></i>
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Bot Active</Label>
                          <p className="text-sm text-muted-foreground">Enable/disable this bot</p>
                        </div>
                        <Switch
                          checked={cpFormData.isActive}
                          onCheckedChange={(checked) => setCpFormData(prev => ({ ...prev, isActive: checked }))}
                          data-testid="cp-active-switch"
                        />
                      </div>

                      <Button 
                        className="w-full"
                        onClick={() => handleSaveConfig("venoxcp")}
                        disabled={saveBotConfigMutation.isPending}
                        data-testid="save-cp-config"
                      >
                        {saveBotConfigMutation.isPending ? "Saving..." : "Save Configuration"}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* System Settings Tab */}
        {activeTab === "system" && (
          <Card>
            <CardHeader>
              <CardTitle>System Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <i className="fas fa-cogs text-6xl mb-6 opacity-50"></i>
                <h3 className="text-xl font-semibold mb-2">System Settings</h3>
                <p>System configuration options will be available here</p>
                <p className="text-sm mt-2">Features like logging, notifications, and performance settings</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Advanced Tab */}
        {activeTab === "advanced" && (
          <Card>
            <CardHeader>
              <CardTitle>Advanced Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <i className="fas fa-wrench text-6xl mb-6 opacity-50"></i>
                <h3 className="text-xl font-semibold mb-2">Advanced Configuration</h3>
                <p>Advanced settings and debugging tools will be available here</p>
                <p className="text-sm mt-2">Features like API limits, webhook settings, and debug options</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
