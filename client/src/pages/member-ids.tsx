import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

const GUILD_ID = "demo-guild-123";

// Mock user ID for demonstration - in real app this would come from user context
const CURRENT_USER_ID = "demo-user-123";

export default function MemberIds() {
  const [searchUsername, setSearchUsername] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("");
  const [newIdentifier, setNewIdentifier] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const { toast } = useToast();

  const { data: memberIds, isLoading } = useQuery({
    queryKey: ["/api/members", CURRENT_USER_ID, "ids"],
  });

  const addMemberIdMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch("/api/members/ids", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to add gaming ID");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/members", CURRENT_USER_ID, "ids"] });
      toast({ title: "Success", description: "Gaming ID added successfully!" });
      setSelectedPlatform("");
      setNewIdentifier("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to add gaming ID. Please try again." });
    },
  });

  const deleteMemberIdMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/members/ids/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete gaming ID");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/members", CURRENT_USER_ID, "ids"] });
      toast({ title: "Success", description: "Gaming ID deleted successfully!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to delete gaming ID. Please try again." });
    },
  });

  const platforms = [
    { value: "apex", label: "Apex Legends", icon: "fas fa-crosshairs", color: "text-orange-500" },
    { value: "cod", label: "Call of Duty", icon: "fas fa-skull-crossbones", color: "text-red-500" },
    { value: "destiny", label: "Destiny 2", icon: "fas fa-star", color: "text-blue-500" },
    { value: "tiktok", label: "TikTok", icon: "fas fa-video", color: "text-pink-500" },
    { value: "twitch", label: "Twitch", icon: "fas fa-tv", color: "text-purple-500" }
  ];

  const addOrUpdateId = () => {
    if (!selectedPlatform || !newIdentifier) return;
    
    addMemberIdMutation.mutate({
      userId: CURRENT_USER_ID,
      platform: selectedPlatform,
      identifier: newIdentifier,
      guildId: GUILD_ID,
    });
  };

  const searchMemberIds = async () => {
    if (!searchUsername) return;
    
    try {
      const response = await fetch(`/api/members/search?username=${encodeURIComponent(searchUsername)}&guildId=${GUILD_ID}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Search failed");
      }
      const results = await response.json();
      setSearchResults(results);
      toast({ 
        title: "Search completed", 
        description: `Found ${results.length} member(s) with gaming IDs` 
      });
    } catch (error: any) {
      toast({ 
        title: "Search failed", 
        description: error.message || "Could not search member IDs. Please try again." 
      });
    }
  };

  const deleteMemberId = (id: string) => {
    deleteMemberIdMutation.mutate(id);
  };

  const getPlatformInfo = (platform: string) => {
    return platforms.find(p => p.value === platform) || { 
      label: platform, 
      icon: "fas fa-gamepad", 
      color: "text-gray-500" 
    };
  };

  return (
    <>
      <Header 
        title="Member IDs"
        description="Manage gaming platform identifiers and search member profiles"
        botType="venoxcp"
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        {/* Add/Update ID Form */}
        <Card>
          <CardHeader>
            <CardTitle>Add Gaming ID</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="platform-select">Platform</Label>
                <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
                  <SelectTrigger data-testid="platform-selector">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {platforms.map((platform) => (
                      <SelectItem key={platform.value} value={platform.value}>
                        <div className="flex items-center space-x-2">
                          <i className={`${platform.icon} ${platform.color}`}></i>
                          <span>{platform.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="identifier-input">Username/ID</Label>
                <Input
                  id="identifier-input"
                  placeholder="Enter your username or ID"
                  value={newIdentifier}
                  onChange={(e) => setNewIdentifier(e.target.value)}
                  data-testid="identifier-input"
                />
              </div>
              
              <div className="flex items-end">
                <Button 
                  onClick={addOrUpdateId}
                  disabled={!selectedPlatform || !newIdentifier || addMemberIdMutation.isPending}
                  className="w-full"
                  data-testid="add-id-button"
                >
                  {addMemberIdMutation.isPending ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                  ) : (
                    <i className="fas fa-plus mr-2"></i>
                  )}
                  {addMemberIdMutation.isPending ? "Saving..." : "Add/Update ID"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search Member IDs */}
        <Card>
          <CardHeader>
            <CardTitle>Search Member IDs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex space-x-4">
              <div className="flex-1">
                <Label htmlFor="search-input">Search by Username</Label>
                <Input
                  id="search-input"
                  placeholder="Enter Discord username to search..."
                  value={searchUsername}
                  onChange={(e) => setSearchUsername(e.target.value)}
                  data-testid="search-member-input"
                />
              </div>
              <div className="flex items-end">
                <Button 
                  onClick={searchMemberIds}
                  disabled={!searchUsername}
                  data-testid="search-member-button"
                >
                  <i className="fas fa-search mr-2"></i>
                  Search
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Search Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {searchResults.map((result: any) => (
                  <div key={`${result.userId}-${result.platform}`} className="border border-border rounded-lg p-4" data-testid={`search-result-${result.userId}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="gaming-gradient p-2 rounded-lg">
                          <i className={`${getPlatformInfo(result.platform).icon} text-white`}></i>
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {result.user.username}#{result.user.discriminator}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {getPlatformInfo(result.platform).label}: {result.identifier}
                          </p>
                        </div>
                      </div>
                      <Badge variant="secondary">{getPlatformInfo(result.platform).label}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* My Gaming IDs */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>My Gaming IDs</CardTitle>
              <Badge variant="secondary">{(memberIds as any[])?.length || 0} platforms</Badge>
            </div>
          </CardHeader>
          
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : !(memberIds as any[]) || (memberIds as any[]).length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-member-ids">
                <i className="fas fa-id-card text-4xl mb-4 opacity-50"></i>
                <p>No gaming IDs registered</p>
                <p className="text-sm">Add your gaming platform IDs above to get started</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(memberIds as any[]).map((memberId: any) => {
                  const platformInfo = getPlatformInfo(memberId.platform);
                  return (
                    <div key={memberId.id} className="border border-border rounded-lg p-4 hover:border-primary/50 transition-colors" data-testid={`member-id-${memberId.platform}`}>
                      <div className="flex items-center space-x-3">
                        <div className="gaming-gradient p-2 rounded-lg">
                          <i className={`${platformInfo.icon} text-white`}></i>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{platformInfo.label}</p>
                          <p className="text-sm text-muted-foreground break-all">{memberId.identifier}</p>
                        </div>
                        <div className="flex space-x-1">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => {
                              setSelectedPlatform(memberId.platform);
                              setNewIdentifier(memberId.identifier);
                            }}
                            data-testid={`edit-${memberId.platform}`}
                          >
                            <i className="fas fa-edit"></i>
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => deleteMemberId(memberId.id)}
                            disabled={deleteMemberIdMutation.isPending}
                            data-testid={`delete-${memberId.platform}`}
                          >
                            <i className="fas fa-trash text-red-500"></i>
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Platform Guide */}
        <Card>
          <CardHeader>
            <CardTitle>Platform ID Guide</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-center space-x-3">
                <i className="fas fa-crosshairs text-orange-500 w-5"></i>
                <span className="font-medium">Apex Legends:</span>
                <span className="text-muted-foreground">Your in-game username or Origin ID</span>
              </div>
              <div className="flex items-center space-x-3">
                <i className="fas fa-skull-crossbones text-red-500 w-5"></i>
                <span className="font-medium">Call of Duty:</span>
                <span className="text-muted-foreground">Activision ID (username#numbers)</span>
              </div>
              <div className="flex items-center space-x-3">
                <i className="fas fa-star text-blue-500 w-5"></i>
                <span className="font-medium">Destiny 2:</span>
                <span className="text-muted-foreground">Bungie name or Steam username</span>
              </div>
              <div className="flex items-center space-x-3">
                <i className="fas fa-video text-pink-500 w-5"></i>
                <span className="font-medium">TikTok:</span>
                <span className="text-muted-foreground">Your TikTok username or profile URL</span>
              </div>
              <div className="flex items-center space-x-3">
                <i className="fas fa-tv text-purple-500 w-5"></i>
                <span className="font-medium">Twitch:</span>
                <span className="text-muted-foreground">Your Twitch username or channel URL</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
