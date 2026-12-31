'use client';

import {
  Alert,
  BackLink,
  Banner,
  Button,
  Checkbox,
  Combobox,
  DataTable,
  DatePicker,
  DateRangePicker,
  Dialog,
  Drawer,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  FileChip,
  Input,
  ListingDetail,
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
  MenuItem,
  NavBar,
  NavItem,
  NavSection,
  PasswordInput,
  Radio,
  RadioGroup,
  SectionNav,
  SegmentedControl,
  Select,
  Switch,
  Tab,
  Tabs,
  TabsList,
  ToastProvider,
  useToast,
  type DataTableColumn,
  type NavBarItem,
} from '@ship-it-ui/ui';
import { useState, type ReactNode } from 'react';

import { ExamplePhoto } from '@/lib/example-photo';

const regions = ['Frankfurt', 'Singapore', 'Virginia'];

const views = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const sections = [
  { id: 'general', label: 'General', href: '#general' },
  { id: 'members', label: 'Members', href: '#members' },
];

const navItems: NavBarItem[] = [
  { id: 'overview', label: 'Overview', href: '#overview' },
  {
    id: 'workspace',
    label: 'Workspace',
    children: [
      { id: 'projects', label: 'Projects', href: '#projects' },
      { id: 'sources', label: 'Sources', href: '#sources' },
    ],
  },
];

interface Service {
  id: string;
  name: string;
  owner: string;
}

const services: Service[] = [
  { id: 's1', name: 'ledger-core', owner: 'Payments' },
  { id: 's2', name: 'auth-edge', owner: 'Platform' },
];

const columns: DataTableColumn<Service>[] = [
  { key: 'name', header: 'Service', accessor: (row) => row.name },
  { key: 'owner', header: 'Owner', accessor: (row) => row.owner },
];

function Sample({ name, children }: { name: string; children: ReactNode }) {
  return <div data-tap={name}>{children}</div>;
}

function ServiceTable({ caption }: { caption: string }) {
  return (
    <DataTable
      caption={caption}
      data={services}
      columns={columns}
      rowKey={(row) => row.id}
      selectable
    />
  );
}

function DialogSample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open a dialog
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Rename" closeButton>
        <p className="text-text-muted text-body">Everyone on the team sees the new name.</p>
      </Dialog>
    </>
  );
}

function DrawerSample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open a drawer
      </Button>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Filters"
        width={320}
        actions={
          <Button size="sm" variant="ghost">
            Reset
          </Button>
        }
      >
        <p className="text-text-muted text-body">No filters are set.</p>
      </Drawer>
    </>
  );
}

function ListingSample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open a listing
      </Button>
      <ListingDetail
        open={open}
        onOpenChange={setOpen}
        photos={['home']}
        renderPhoto={(_src, _index, mode) => (
          <ExamplePhoto icon="home" mode={mode === 'lightbox' ? 'contain' : 'cover'} />
        )}
        title="Cabin by the lake"
        price="$189"
        priceUnit="/night"
        noStructuredData
      />
    </>
  );
}

function ToastSample() {
  const { toast } = useToast();
  return (
    <Button variant="secondary" onClick={() => toast({ title: 'Changes saved', duration: 0 })}>
      Show a toast
    </Button>
  );
}

export default function Example() {
  return (
    <div className="flex w-full max-w-[480px] min-w-0 flex-col gap-[60px]">
      <Sample name="button">
        <Button>Deploy</Button>
      </Sample>
      <Sample name="input">
        <Input aria-label="Service" placeholder="checkout-svc" />
      </Sample>
      <Sample name="select">
        <Select aria-label="Region" options={regions} />
      </Sample>

      <Sample name="switch">
        <Switch label="Auto-refresh" />
      </Sample>
      <Sample name="switch-sm">
        <Switch size="sm" label="Compact view" />
      </Sample>
      <Sample name="checkbox">
        <Checkbox label="Ingest pull requests" />
      </Sample>
      <Sample name="radio">
        <RadioGroup aria-label="Who can see it">
          <Radio value="team" label="Everyone on the team" />
        </RadioGroup>
      </Sample>

      <Sample name="combobox">
        <Combobox aria-label="Repository" placeholder="Search repos…" options={regions} />
      </Sample>
      <Sample name="date-picker">
        <DatePicker aria-label="Start date" />
      </Sample>
      <Sample name="date-range-picker">
        <DateRangePicker aria-label="Trip dates" months={1} />
      </Sample>

      <Sample name="combobox-option">
        <Combobox aria-label="Deploy region" placeholder="Search regions…" options={regions} />
      </Sample>
      <Sample name="tab">
        <Tabs defaultValue="graph">
          <TabsList aria-label="Layout">
            <Tab value="graph">Graph</Tab>
            <Tab value="table">Table</Tab>
          </TabsList>
        </Tabs>
      </Sample>
      <Sample name="tab-pill">
        <Tabs variant="pill" defaultValue="graph">
          <TabsList aria-label="View">
            <Tab value="graph">Graph</Tab>
            <Tab value="table">Table</Tab>
          </TabsList>
        </Tabs>
      </Sample>
      <Sample name="section-nav">
        <SectionNav label="Settings sections" items={sections} value="general" />
      </Sample>
      <Sample name="nav-item">
        <NavItem label="Projects" href="#projects" />
      </Sample>
      <Sample name="nav-section">
        <NavSection label="Workspace" collapsible defaultOpen={false}>
          <NavItem label="Members" href="#members" />
        </NavSection>
      </Sample>
      <Sample name="nav-bar">
        <NavBar items={navItems} responsive={false} />
      </Sample>
      <Sample name="nav-bar-item">
        <NavBar items={navItems} responsive={false} />
      </Sample>
      <Sample name="nav-bar-group">
        <NavBar orientation="vertical" items={navItems} responsive={false} />
      </Sample>
      <Sample name="segment">
        <SegmentedControl aria-label="Period" options={views} defaultValue="weekly" />
      </Sample>
      <Sample name="segment-sm">
        <SegmentedControl size="sm" aria-label="Report" options={views} defaultValue="weekly" />
      </Sample>
      <Sample name="menu-item">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary">Open a menu</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <MenuItem>Rename</MenuItem>
            <MenuItem>Duplicate</MenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Sample>
      <Sample name="menubar-trigger">
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>Project</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>New project</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </Sample>
      <Sample name="select-option">
        <Select aria-label="Backup region" options={regions} />
      </Sample>
      <Sample name="back-link">
        <BackLink href="#projects">Back to projects</BackLink>
      </Sample>

      <Sample name="dialog-close">
        <DialogSample />
      </Sample>
      <Sample name="drawer-close">
        <DrawerSample />
      </Sample>
      <Sample name="listing-close">
        <ListingSample />
      </Sample>
      <Sample name="alert-dismiss">
        <Alert title="The token expires in 3 days" live="off" onDismiss={() => {}} />
      </Sample>
      <Sample name="banner-dismiss">
        <Banner live="off" onDismiss={() => {}}>
          Maintenance starts at noon.
        </Banner>
      </Sample>
      <Sample name="toast-dismiss">
        <ToastProvider>
          <ToastSample />
        </ToastProvider>
      </Sample>
      <Sample name="password-reveal">
        <PasswordInput aria-label="Password" autoComplete="off" />
      </Sample>
      <Sample name="file-remove">
        <FileChip name="runbook.pdf" size="2.4 MB" onRemove={() => {}} />
      </Sample>
      <Sample name="nav-bar-menu">
        <NavBar items={navItems} brand="Workspace" />
      </Sample>
      <Sample name="sort-button">
        <ServiceTable caption="Services to sort" />
      </Sample>
      <Sample name="select-all">
        <ServiceTable caption="Services to select together" />
      </Sample>
      <Sample name="select-row">
        <ServiceTable caption="Services to select one by one" />
      </Sample>
    </div>
  );
}
