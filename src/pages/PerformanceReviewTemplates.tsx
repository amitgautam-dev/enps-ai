import { useState, useEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router-dom"
import { apiService } from "@/services/api"
import { PerformanceReviewKRA, PerformanceReviewKPI } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react"
import { toast } from "sonner"

export function PerformanceReviewTemplates() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = !id || id === "new"

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [kras, setKras] = useState<PerformanceReviewKRA[]>([])
  const [kraDialogOpen, setKraDialogOpen] = useState(false)
  const [kpiDialogOpen, setKpiDialogOpen] = useState(false)
  const [editingKraIndex, setEditingKraIndex] = useState<number | null>(null)
  const [editingKpiIndex, setEditingKpiIndex] = useState<number | null>(null)
  const [currentKraIndex, setCurrentKraIndex] = useState<number | null>(null)

  // Form state for KRA
  const [kraName, setKraName] = useState("")
  const [kraDescription, setKraDescription] = useState("")
  const [kraWeight, setKraWeight] = useState("")

  // Form state for KPI
  const [kpiName, setKpiName] = useState("")
  const [kpiDescription, setKpiDescription] = useState("")
  const [kpiWeight, setKpiWeight] = useState("")

  const { data: template, isLoading } = useQuery({
    queryKey: ["performance-review-template", id],
    queryFn: () => apiService.getPerformanceReviewTemplate(id!),
    enabled: !isNew && !!id,
  })

  // Update state when template data is loaded
  useEffect(() => {
    if (template && !isNew) {
      setName(template.name)
      setDescription(template.description || "")
      // Ensure kras is an array and kpis within each kra is also an array
      const krasData = (template.kras || []).map((kra: any) => ({
        id: kra.id,
        name: kra.name,
        description: kra.description,
        weight: kra.weight,
        order_index: kra.order_index,
        kpis: Array.isArray(kra.kpis) ? kra.kpis : (typeof kra.kpis === 'string' ? JSON.parse(kra.kpis) : (kra.kpis || []))
      }))
      setKras(krasData)
    } else if (isNew) {
      // Reset form for new template
      setName("")
      setDescription("")
      setKras([])
    }
  }, [template, isNew])

  const createMutation = useMutation({
    mutationFn: () =>
      apiService.createPerformanceReviewTemplate({
        name,
        description,
        kras: kras.map((kra, idx) => ({
          ...kra,
          order_index: idx,
          kpis: kra.kpis?.map((kpi, kpiIdx) => ({
            ...kpi,
            order_index: kpiIdx,
          })) || [],
        })),
      }),
    onSuccess: () => {
      toast.success("Template created successfully")
      queryClient.invalidateQueries({ queryKey: ["performance-review-templates"] })
      navigate("/performance-reviews")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create template")
    },
  })

  const updateMutation = useMutation({
    mutationFn: () =>
      apiService.updatePerformanceReviewTemplate(id!, {
        name,
        description,
        kras: kras.map((kra, idx) => ({
          ...kra,
          order_index: idx,
          kpis: kra.kpis?.map((kpi, kpiIdx) => ({
            ...kpi,
            order_index: kpiIdx,
          })) || [],
        })),
      }),
    onSuccess: () => {
      toast.success("Template updated successfully")
      queryClient.invalidateQueries({ queryKey: ["performance-review-templates"] })
      queryClient.invalidateQueries({ queryKey: ["performance-review-template", id] })
      navigate("/performance-reviews")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update template")
    },
  })

  const handleAddKRA = () => {
    setEditingKraIndex(null)
    setKraName("")
    setKraDescription("")
    setKraWeight("")
    setKraDialogOpen(true)
  }

  const handleEditKRA = (index: number) => {
    const kra = kras[index]
    setEditingKraIndex(index)
    setKraName(kra.name)
    setKraDescription(kra.description || "")
    setKraWeight(kra.weight?.toString() || "")
    setKraDialogOpen(true)
  }

  const handleSaveKRA = () => {
    const newKra: PerformanceReviewKRA = {
      id: editingKraIndex !== null ? kras[editingKraIndex].id : `kra-${Date.now()}`,
      name: kraName,
      description: kraDescription || undefined,
      weight: kraWeight ? parseFloat(kraWeight) : undefined,
      order_index: editingKraIndex !== null ? kras[editingKraIndex].order_index : kras.length,
      kpis: editingKraIndex !== null ? kras[editingKraIndex].kpis : [],
    }

    if (editingKraIndex !== null) {
      const updated = [...kras]
      updated[editingKraIndex] = newKra
      setKras(updated)
    } else {
      setKras([...kras, newKra])
    }

    setKraDialogOpen(false)
  }

  const handleDeleteKRA = (index: number) => {
    setKras(kras.filter((_, i) => i !== index))
  }

  const handleAddKPI = (kraIndex: number) => {
    setCurrentKraIndex(kraIndex)
    setEditingKpiIndex(null)
    setKpiName("")
    setKpiDescription("")
    setKpiWeight("")
    setKpiDialogOpen(true)
  }

  const handleEditKPI = (kraIndex: number, kpiIndex: number) => {
    const kpi = kras[kraIndex].kpis?.[kpiIndex]
    if (!kpi) return

    setCurrentKraIndex(kraIndex)
    setEditingKpiIndex(kpiIndex)
    setKpiName(kpi.name)
    setKpiDescription(kpi.description || "")
    setKpiWeight(kpi.weight?.toString() || "")
    setKpiDialogOpen(true)
  }

  const handleSaveKPI = () => {
    if (currentKraIndex === null) return

    const newKpi: PerformanceReviewKPI = {
      id: editingKpiIndex !== null && kras[currentKraIndex].kpis?.[editingKpiIndex]
        ? kras[currentKraIndex].kpis![editingKpiIndex].id
        : `kpi-${Date.now()}`,
      name: kpiName,
      description: kpiDescription || undefined,
      weight: kpiWeight ? parseFloat(kpiWeight) : undefined,
      order_index: editingKpiIndex !== null && kras[currentKraIndex].kpis?.[editingKpiIndex]
        ? kras[currentKraIndex].kpis![editingKpiIndex].order_index
        : (kras[currentKraIndex].kpis?.length || 0),
    }

    const updated = [...kras]
    if (editingKpiIndex !== null && updated[currentKraIndex].kpis) {
      updated[currentKraIndex].kpis![editingKpiIndex] = newKpi
    } else {
      if (!updated[currentKraIndex].kpis) {
        updated[currentKraIndex].kpis = []
      }
      updated[currentKraIndex].kpis!.push(newKpi)
    }

    setKras(updated)
    setKpiDialogOpen(false)
  }

  const handleDeleteKPI = (kraIndex: number, kpiIndex: number) => {
    const updated = [...kras]
    if (updated[kraIndex].kpis) {
      updated[kraIndex].kpis = updated[kraIndex].kpis!.filter((_, i) => i !== kpiIndex)
      setKras(updated)
    }
  }

  if (isLoading) {
    return <div className="p-6">Loading template...</div>
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={() => navigate("/performance-reviews")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold mt-2">
            {isNew ? "Create Performance Review Template" : "Edit Template"}
          </h1>
        </div>
        <Button
          onClick={() => (isNew ? createMutation.mutate() : updateMutation.mutate())}
          disabled={createMutation.isPending || updateMutation.isPending || !name.trim()}
        >
          <Save className="mr-2 h-4 w-4" />
          {isNew ? "Create" : "Update"} Template
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Template Details</CardTitle>
          <CardDescription>Basic information about the performance review template</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Template Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Quarterly Performance Review"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the purpose of this template..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Key Result Areas (KRAs)</CardTitle>
              <CardDescription>Define the main areas of performance evaluation</CardDescription>
            </div>
            <Button onClick={handleAddKRA}>
              <Plus className="mr-2 h-4 w-4" />
              Add KRA
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading template...
            </div>
          ) : !kras || kras.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No KRAs added yet. Click "Add KRA" to get started.
            </div>
          ) : (
            kras.map((kra, kraIndex) => (
              <Card key={kra.id} className="border-l-4 border-l-primary">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{kra.name}</CardTitle>
                      {kra.description && (
                        <CardDescription className="mt-1">{kra.description}</CardDescription>
                      )}
                      {kra.weight && (
                        <Badge variant="outline" className="mt-2">
                          Weight: {kra.weight}%
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditKRA(kraIndex)}>
                        Edit
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteKRA(kraIndex)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Key Performance Indicators (KPIs)</Label>
                    <Button variant="outline" size="sm" onClick={() => handleAddKPI(kraIndex)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add KPI
                    </Button>
                  </div>
                  {kra.kpis && kra.kpis.length > 0 ? (
                    <div className="space-y-2 pl-4">
                      {kra.kpis.map((kpi, kpiIndex) => (
                        <div
                          key={kpi.id}
                          className="flex items-center justify-between p-3 bg-muted rounded-lg"
                        >
                          <div className="flex-1">
                            <p className="font-medium">{kpi.name}</p>
                            {kpi.description && (
                              <p className="text-sm text-muted-foreground">{kpi.description}</p>
                            )}
                            {kpi.weight && (
                              <Badge variant="outline" className="mt-1">
                                Weight: {kpi.weight}%
                              </Badge>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditKPI(kraIndex, kpiIndex)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteKPI(kraIndex, kpiIndex)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground text-sm">
                      No KPIs added yet. Click "Add KPI" to add performance indicators.
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      {/* KRA Dialog */}
      <Dialog open={kraDialogOpen} onOpenChange={setKraDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingKraIndex !== null ? "Edit KRA" : "Add KRA"}</DialogTitle>
            <DialogDescription>
              Define a Key Result Area for performance evaluation
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="kra-name">KRA Name *</Label>
              <Input
                id="kra-name"
                value={kraName}
                onChange={(e) => setKraName(e.target.value)}
                placeholder="e.g., Technical Skills"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kra-description">Description</Label>
              <Textarea
                id="kra-description"
                value={kraDescription}
                onChange={(e) => setKraDescription(e.target.value)}
                placeholder="Describe this KRA..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kra-weight">Weight (%)</Label>
              <Input
                id="kra-weight"
                type="number"
                min="0"
                max="100"
                value={kraWeight}
                onChange={(e) => setKraWeight(e.target.value)}
                placeholder="e.g., 30"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKraDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveKRA} disabled={!kraName.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* KPI Dialog */}
      <Dialog open={kpiDialogOpen} onOpenChange={setKpiDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingKpiIndex !== null ? "Edit KPI" : "Add KPI"}</DialogTitle>
            <DialogDescription>
              Define a Key Performance Indicator for this KRA
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="kpi-name">KPI Name *</Label>
              <Input
                id="kpi-name"
                value={kpiName}
                onChange={(e) => setKpiName(e.target.value)}
                placeholder="e.g., Code Quality"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kpi-description">Description</Label>
              <Textarea
                id="kpi-description"
                value={kpiDescription}
                onChange={(e) => setKpiDescription(e.target.value)}
                placeholder="Describe this KPI..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kpi-weight">Weight (%)</Label>
              <Input
                id="kpi-weight"
                type="number"
                min="0"
                max="100"
                value={kpiWeight}
                onChange={(e) => setKpiWeight(e.target.value)}
                placeholder="e.g., 50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKpiDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveKPI} disabled={!kpiName.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
