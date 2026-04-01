import { Heart } from 'lucide-react';

export default function Footer() {
    return (
        <footer className="bg-gray-900 text-gray-400 py-8 mt-auto">
            <div className="w-full px-6 sm:px-10 lg:px-16">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Heart className="h-5 w-5 text-emerald-500" />
                        <span className="text-white font-semibold">GolfCharity</span>
                        <span className="text-sm">— Play. Win. Give.</span>
                    </div>
                    <p className="text-sm">
                        &copy; {new Date().getFullYear()} Golf Charity Subscription Platform. All rights reserved.
                    </p>
                </div>
            </div>
        </footer>
    );
}
